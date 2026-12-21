// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface AddPersonInput {
  name: string;
  handle: string;
}
export interface AddPersonOutput {
  id: string;
  name: string;
  handle: string;
}
export function addPerson(input: AddPersonInput): Promise<AddPersonOutput> {
  return api.post<AddPersonOutput>(`/api/public/people`, input);
}

export interface ListPeopleOutput {
  people: {
    id: string;
    name: string;
    handle: string;
  }[];
}
export function listPeople(): Promise<ListPeopleOutput> {
  return api.get<ListPeopleOutput>(`/api/public/people`);
}
