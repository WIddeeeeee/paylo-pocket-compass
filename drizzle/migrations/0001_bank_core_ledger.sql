CREATE TABLE public.bank_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('everyday', 'savings')),
  name text NOT NULL,
  account_number text NOT NULL UNIQUE CHECK (account_number ~ '^[0-9]{12}$'),
  balance_cents bigint NOT NULL DEFAULT 0 CHECK (balance_cents >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, kind)
);
GRANT SELECT ON public.bank_accounts TO authenticated;
GRANT ALL ON public.bank_accounts TO service_role;
ALTER TABLE public.bank_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers read their own accounts" ON public.bank_accounts
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.bank_transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  idempotency_key uuid NOT NULL,
  from_account_id uuid NOT NULL REFERENCES public.bank_accounts(id),
  to_account_id uuid NOT NULL REFERENCES public.bank_accounts(id),
  amount_cents bigint NOT NULL CHECK (amount_cents > 0),
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, idempotency_key),
  CHECK (from_account_id <> to_account_id)
);
CREATE INDEX bank_transfers_from_idx ON public.bank_transfers (from_account_id);
CREATE INDEX bank_transfers_to_idx ON public.bank_transfers (to_account_id);
GRANT SELECT ON public.bank_transfers TO authenticated;
GRANT ALL ON public.bank_transfers TO service_role;
ALTER TABLE public.bank_transfers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers read transfers they sent" ON public.bank_transfers
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.bank_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES public.bank_accounts(id),
  user_id uuid NOT NULL,
  transfer_id uuid REFERENCES public.bank_transfers(id),
  amount_cents bigint NOT NULL CHECK (amount_cents <> 0),
  balance_after_cents bigint NOT NULL CHECK (balance_after_cents >= 0),
  title text NOT NULL,
  symbol text NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX bank_entries_user_recent_idx ON public.bank_entries (user_id, created_at DESC, id);
CREATE INDEX bank_entries_account_idx ON public.bank_entries (account_id);
CREATE INDEX bank_entries_transfer_idx ON public.bank_entries (transfer_id);
GRANT SELECT ON public.bank_entries TO authenticated;
GRANT ALL ON public.bank_entries TO service_role;
ALTER TABLE public.bank_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers read their own entries" ON public.bank_entries
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.bank_cards (
  user_id uuid PRIMARY KEY,
  frozen boolean NOT NULL DEFAULT false,
  online_payments boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.bank_cards TO authenticated;
GRANT ALL ON public.bank_cards TO service_role;
ALTER TABLE public.bank_cards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers read their own card settings" ON public.bank_cards
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Customers change their own card settings" ON public.bank_cards
  FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

ALTER TABLE public.saved_people
  ADD COLUMN account_number text CHECK (account_number IS NULL OR account_number ~ '^[0-9]{12}$');

-- Entries and transfers are written once: nothing may change or remove them, whoever asks.
CREATE FUNCTION public.bank_refuse_change() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  RAISE EXCEPTION 'PAYLO:immutable' USING ERRCODE = 'P0001';
END;
$$;
CREATE TRIGGER bank_entries_immutable BEFORE UPDATE OR DELETE ON public.bank_entries
  FOR EACH ROW EXECUTE FUNCTION public.bank_refuse_change();
CREATE TRIGGER bank_entries_no_truncate BEFORE TRUNCATE ON public.bank_entries
  FOR EACH STATEMENT EXECUTE FUNCTION public.bank_refuse_change();
CREATE TRIGGER bank_transfers_immutable BEFORE UPDATE OR DELETE ON public.bank_transfers
  FOR EACH ROW EXECUTE FUNCTION public.bank_refuse_change();
CREATE TRIGGER bank_transfers_no_truncate BEFORE TRUNCATE ON public.bank_transfers
  FOR EACH STATEMENT EXECUTE FUNCTION public.bank_refuse_change();

-- A balance changes only inside a posting step, an account opens at zero, and accounts are never removed.
CREATE FUNCTION public.bank_guard_account() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.balance_cents <> 0 THEN RAISE EXCEPTION 'PAYLO:immutable' USING ERRCODE = 'P0001'; END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'DELETE' THEN RAISE EXCEPTION 'PAYLO:immutable' USING ERRCODE = 'P0001'; END IF;
  IF NEW.id <> OLD.id OR NEW.user_id <> OLD.user_id OR NEW.account_number <> OLD.account_number OR NEW.kind <> OLD.kind THEN
    RAISE EXCEPTION 'PAYLO:immutable' USING ERRCODE = 'P0001';
  END IF;
  IF NEW.balance_cents <> OLD.balance_cents AND coalesce(current_setting('paylo.posting', true), '') <> 'on' THEN
    RAISE EXCEPTION 'PAYLO:immutable' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER bank_accounts_guard BEFORE INSERT OR UPDATE OR DELETE ON public.bank_accounts
  FOR EACH ROW EXECUTE FUNCTION public.bank_guard_account();
CREATE TRIGGER bank_accounts_no_truncate BEFORE TRUNCATE ON public.bank_accounts
  FOR EACH STATEMENT EXECUTE FUNCTION public.bank_refuse_change();

CREATE FUNCTION public.bank_new_account_number() RETURNS text
LANGUAGE sql VOLATILE SET search_path = '' AS $$
  SELECT lpad(((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 15))::bit(60)::bigint) % 1000000000000)::text, 12, '0');
$$;

-- Opens the signed-in customer's Everyday and Savings accounts and card settings; safe to call again.
CREATE FUNCTION public.bank_open_accounts() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_kind text;
  v_try int;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'PAYLO:signed-out' USING ERRCODE = 'P0001'; END IF;
  FOREACH v_kind IN ARRAY ARRAY['everyday', 'savings'] LOOP
    CONTINUE WHEN EXISTS (SELECT 1 FROM public.bank_accounts a WHERE a.user_id = v_uid AND a.kind = v_kind);
    FOR v_try IN 1..5 LOOP
      BEGIN
        INSERT INTO public.bank_accounts (user_id, kind, name, account_number)
        VALUES (v_uid, v_kind, CASE v_kind WHEN 'everyday' THEN 'Everyday' ELSE 'Savings' END, public.bank_new_account_number());
        EXIT;
      EXCEPTION WHEN unique_violation THEN
        -- Another request opened it, or the number is taken: stop if the account is there, else draw again.
        EXIT WHEN EXISTS (SELECT 1 FROM public.bank_accounts a WHERE a.user_id = v_uid AND a.kind = v_kind);
      END;
    END LOOP;
  END LOOP;
  INSERT INTO public.bank_cards (user_id) VALUES (v_uid) ON CONFLICT (user_id) DO NOTHING;
END;
$$;

-- Moves money from one of the signed-in customer's accounts to another of theirs, or to a Paylo account number.
-- Returns the id of the sender's entry. The same key never moves money twice.
CREATE FUNCTION public.bank_transfer(
  p_from uuid,
  p_amount_cents bigint,
  p_key uuid,
  p_to_account uuid DEFAULT NULL,
  p_to_number text DEFAULT NULL,
  p_label text DEFAULT NULL,
  p_note text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_from public.bank_accounts%ROWTYPE;
  v_to public.bank_accounts%ROWTYPE;
  v_to_id uuid;
  v_transfer uuid;
  v_entry uuid;
  v_own boolean;
  v_note text := nullif(left(btrim(coalesce(p_note, '')), 80), '');
  v_label text := nullif(left(btrim(coalesce(p_label, '')), 80), '');
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'PAYLO:signed-out' USING ERRCODE = 'P0001'; END IF;
  IF p_key IS NULL OR p_from IS NULL THEN RAISE EXCEPTION 'PAYLO:unknown' USING ERRCODE = 'P0001'; END IF;
  IF p_amount_cents IS NULL OR p_amount_cents <= 0 THEN RAISE EXCEPTION 'PAYLO:no-amount' USING ERRCODE = 'P0001'; END IF;
  IF p_amount_cents > 1000000 THEN RAISE EXCEPTION 'PAYLO:over-limit' USING ERRCODE = 'P0001'; END IF;
  IF (p_to_account IS NULL) = (p_to_number IS NULL) THEN RAISE EXCEPTION 'PAYLO:unknown' USING ERRCODE = 'P0001'; END IF;

  SELECT e.id INTO v_entry
  FROM public.bank_transfers t
  JOIN public.bank_entries e ON e.transfer_id = t.id AND e.account_id = t.from_account_id
  WHERE t.user_id = v_uid AND t.idempotency_key = p_key;
  IF FOUND THEN RETURN v_entry; END IF;

  IF p_to_account IS NOT NULL THEN
    SELECT a.id INTO v_to_id FROM public.bank_accounts a WHERE a.id = p_to_account AND a.user_id = v_uid;
  ELSE
    SELECT a.id INTO v_to_id FROM public.bank_accounts a WHERE a.account_number = p_to_number;
  END IF;
  IF v_to_id IS NULL THEN RAISE EXCEPTION 'PAYLO:unknown' USING ERRCODE = 'P0001'; END IF;
  IF v_to_id = p_from THEN RAISE EXCEPTION 'PAYLO:same-account' USING ERRCODE = 'P0001'; END IF;

  -- Lock both accounts in one fixed order, so two payments crossing each other cannot deadlock.
  PERFORM 1 FROM public.bank_accounts a WHERE a.id IN (p_from, v_to_id) ORDER BY a.id FOR UPDATE;
  SELECT * INTO v_from FROM public.bank_accounts a WHERE a.id = p_from AND a.user_id = v_uid;
  IF NOT FOUND THEN RAISE EXCEPTION 'PAYLO:unknown' USING ERRCODE = 'P0001'; END IF;
  SELECT * INTO v_to FROM public.bank_accounts a WHERE a.id = v_to_id;
  IF v_from.balance_cents < p_amount_cents THEN RAISE EXCEPTION 'PAYLO:too-much' USING ERRCODE = 'P0001'; END IF;
  v_own := v_to.user_id = v_uid;

  PERFORM set_config('paylo.posting', 'on', true);
  UPDATE public.bank_accounts SET balance_cents = balance_cents - p_amount_cents WHERE id = v_from.id;
  UPDATE public.bank_accounts SET balance_cents = balance_cents + p_amount_cents WHERE id = v_to.id;
  PERFORM set_config('paylo.posting', 'off', true);

  INSERT INTO public.bank_transfers (user_id, idempotency_key, from_account_id, to_account_id, amount_cents, note)
  VALUES (v_uid, p_key, v_from.id, v_to.id, p_amount_cents, v_note)
  RETURNING id INTO v_transfer;

  INSERT INTO public.bank_entries (account_id, user_id, transfer_id, amount_cents, balance_after_cents, title, symbol, note)
  VALUES (
    v_from.id, v_uid, v_transfer, -p_amount_cents, v_from.balance_cents - p_amount_cents,
    CASE WHEN v_own THEN 'To ' || v_to.name ELSE coalesce(v_label, 'Paylo account ending ' || right(v_to.account_number, 4)) END,
    CASE WHEN v_own THEN 'arrow.up.arrow.down' ELSE 'person' END,
    v_note
  ) RETURNING id INTO v_entry;

  INSERT INTO public.bank_entries (account_id, user_id, transfer_id, amount_cents, balance_after_cents, title, symbol, note)
  VALUES (
    v_to.id, v_to.user_id, v_transfer, p_amount_cents, v_to.balance_cents + p_amount_cents,
    CASE WHEN v_own THEN 'From ' || v_from.name ELSE 'From Paylo account ending ' || right(v_from.account_number, 4) END,
    CASE WHEN v_own THEN 'arrow.up.arrow.down' ELSE 'person' END,
    v_note
  );

  RETURN v_entry;
END;
$$;

-- Money the bank itself adds to an account. Never callable from the app.
CREATE FUNCTION public.bank_deposit(p_account_number text, p_amount_cents bigint, p_title text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_acct public.bank_accounts%ROWTYPE;
  v_entry uuid;
BEGIN
  IF p_amount_cents IS NULL OR p_amount_cents <= 0 THEN RAISE EXCEPTION 'PAYLO:no-amount' USING ERRCODE = 'P0001'; END IF;
  SELECT * INTO v_acct FROM public.bank_accounts a WHERE a.account_number = p_account_number FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PAYLO:unknown' USING ERRCODE = 'P0001'; END IF;
  PERFORM set_config('paylo.posting', 'on', true);
  UPDATE public.bank_accounts SET balance_cents = balance_cents + p_amount_cents WHERE id = v_acct.id;
  PERFORM set_config('paylo.posting', 'off', true);
  INSERT INTO public.bank_entries (account_id, user_id, amount_cents, balance_after_cents, title, symbol)
  VALUES (v_acct.id, v_acct.user_id, p_amount_cents, v_acct.balance_cents + p_amount_cents, left(coalesce(nullif(btrim(p_title), ''), 'Deposit'), 80), 'building.columns')
  RETURNING id INTO v_entry;
  RETURN v_entry;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.bank_open_accounts() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.bank_transfer(uuid, bigint, uuid, uuid, text, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.bank_deposit(text, bigint, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.bank_new_account_number() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.bank_refuse_change() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.bank_guard_account() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bank_open_accounts() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.bank_transfer(uuid, bigint, uuid, uuid, text, text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.bank_deposit(text, bigint, text) TO service_role;