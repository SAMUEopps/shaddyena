// types/chama.ts
export interface ChamaGroup {
  _id: string;
  name: string;
  description?: string;
  groupCode: string;
  status: string;
  memberRole?: string;
  __v?: number;
}