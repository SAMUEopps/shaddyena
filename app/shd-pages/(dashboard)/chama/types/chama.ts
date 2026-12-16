// // types/chama.ts
// export interface ChamaGroup {
//   _id: string;
//   name: string;
//   description?: string;
//   groupCode: string;
//   status: string;
//   memberRole?: string;
//   __v?: number;
// }


// shd-pages/chama/types/chama.ts
export interface ChamaGroup {
  _id: string;
  name: string;
  description?: string;
  groupCode: string;
  status: string;
  memberRole?: string;
  memberCount?: number;
  totalSavings?: number;
  organizationId?: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}