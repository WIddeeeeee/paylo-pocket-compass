// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface AddPersonInput {
  name: string;
  handle: string;
  accountNumber?: string;
}
export interface AddPersonOutput {
  id: string;
  name: string;
  handle: string;
  accountNumber: string | null;
}
export function addPerson(input: AddPersonInput): Promise<AddPersonOutput> {
  return api.post<AddPersonOutput>(`/api/public/people`, input);
}

export interface GetBankOutput {
  accounts: {
    id: string;
    name: string;
    kind: "everyday" | "savings" | "__unknown__";
    number: string;
    balance: number;
  }[];
  entries: {
    id: string;
    accountId: string;
    title: string;
    symbol: string;
    amount: number;
    at: string;
    note: string | null;
  }[];
  card: {
    frozen: boolean;
    onlinePayments: boolean;
  };
}
export function getBank(): Promise<GetBankOutput> {
  return api.get<GetBankOutput>(`/api/public/bank`).then((data) => _knownEnums(data, {"props":{"accounts":{"items":{"props":{"kind":{"enum":["everyday","savings"]}}}}}}) as GetBankOutput);
}

export interface ListPeopleOutput {
  people: {
    id: string;
    name: string;
    handle: string;
    accountNumber: string | null;
  }[];
}
export function listPeople(): Promise<ListPeopleOutput> {
  return api.get<ListPeopleOutput>(`/api/public/people`);
}

export interface SetCardInput {
  frozen?: boolean;
  onlinePayments?: boolean;
}
export interface SetCardOutput {
  frozen: boolean;
  onlinePayments: boolean;
}
export function setCard(input: SetCardInput = {}): Promise<SetCardOutput> {
  return api.patch<SetCardOutput>(`/api/public/bank/card`, input);
}

export interface TransferMoneyInput {
  fromId: string;
  toAccountId?: string;
  toPersonId?: string;
  amount: number;
  note?: string;
  key: string;
}
export interface TransferMoneyOutput {
  entryId: string;
}
export function transferMoney(input: TransferMoneyInput): Promise<TransferMoneyOutput> {
  return api.post<TransferMoneyOutput>(`/api/public/bank/transfers`, input);
}
