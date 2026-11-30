// // // shd-lib/services/mpesaPaymentService.ts
// // import { initSTKPush, queryTransactionStatus } from '@/shd-lib/lib/mpesa';
// // import { connectToDatabase } from '@/shd-lib/lib/mongodb';
// // import Transaction from '@/shd-models/models/Transaction';
// // import User from '@/shd-models/models/User';
// // import mongoose from 'mongoose';

// // export class MpesaPaymentService {
// //   private userId: string;
// //   private user: any;

// //   constructor(userId: string) {
// //     this.userId = userId;
// //   }

// //   private async getUser() {
// //     if (!this.user) {
// //       await connectToDatabase();
// //       this.user = await User.findById(this.userId);
// //     }
// //     return this.user;
// //   }

// //   private generateReference(prefix: string): string {
// //     return `${prefix}-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
// //   }

// //   async initiatePayment(
// //     amount: number,
// //     purpose: 'membership' | 'savings' | 'investment',
// //     metadata: any = {}
// //   ): Promise<{ checkoutRequestId: string; transactionId: string }> {
// //     const user = await this.getUser();
// //     if (!user) throw new Error('User not found');

// //     // Generate reference based on purpose
// //     const referencePrefix = purpose === 'membership' ? 'MEM' : 
// //                            purpose === 'savings' ? 'SAV' : 'INV';
// //     const accountReference = this.generateReference(referencePrefix);

// //     // Create transaction record
// //     const transaction = await Transaction.create({
// //       userId: this.userId,
// //       transactionId: `STK-${Date.now()}`,
// //       amount: amount,
// //       type: 'payment',
// //       status: 'pending',
// //       purpose: purpose,
// //       accountReference: accountReference,
// //       metadata: {
// //         ...metadata,
// //         userPhoneNumber: user.phoneNumber,
// //         userEmail: user.email,
// //         purpose: purpose,
// //         amount: amount
// //       }
// //     });

// //     try {
// //       // Initiate STK Push
// //       const response = await initSTKPush(
// //         user.phoneNumber,
// //         amount,
// //         accountReference
// //       );

// //       // Update transaction with checkout request ID
// //       transaction.checkoutRequestId = response.CheckoutRequestID;
// //       transaction.transactionId = response.CheckoutRequestID;
// //       await transaction.save();

// //       return {
// //         checkoutRequestId: response.CheckoutRequestID,
// //         transactionId: transaction._id.toString()
// //       };

// //     } catch (error) {
// //       // Update transaction as failed
// //       transaction.status = 'failed';
// //       //transaction.errorMessage = error.message;
// //       await transaction.save();
// //       throw error;
// //     }
// //   }

// //   async queryPaymentStatus(checkoutRequestId: string): Promise<any> {
// //     try {
// //       const result = await queryTransactionStatus(checkoutRequestId);
      
// //       // Update transaction status
// //       const transaction = await Transaction.findOne({ 
// //         checkoutRequestId: checkoutRequestId 
// //       });

// //       if (transaction) {
// //         if (result.ResultCode === 0) {
// //           transaction.status = 'success';
// //           transaction.metadata = {
// //             ...transaction.metadata,
// //             mpesaReceipt: result.CallbackMetadata?.Item?.find(
// //               (item: any) => item.Name === 'MpesaReceiptNumber'
// //             )?.Value,
// //             transactionDate: result.CallbackMetadata?.Item?.find(
// //               (item: any) => item.Name === 'TransactionDate'
// //             )?.Value
// //           };
// //         } else {
// //           transaction.status = 'failed';
// //           transaction.errorMessage = result.ResultDesc;
// //         }
// //         await transaction.save();
// //       }

// //       return {
// //         status: result.ResultCode === 0 ? 'success' : 'failed',
// //         message: result.ResultDesc,
// //         transaction: transaction
// //       };

// //     } catch (error) {
// //       console.error('Payment status query error:', error);
// //       throw error;
// //     }
// //   }

// //   async handleSuccessfulPayment(transactionId: string): Promise<any> {
// //     const session = await mongoose.startSession();
// //     session.startTransaction();

// //     try {
// //       const transaction = await Transaction.findById(transactionId).session(session);
// //       if (!transaction) throw new Error('Transaction not found');

// //       const user = await User.findById(transaction.userId).session(session);
// //       if (!user) throw new Error('User not found');

// //       let result = {};

// //       switch (transaction.purpose) {
// //         case 'membership':
// //           result = await this.processMembershipActivation(user, transaction, session);
// //           break;
// //         case 'savings':
// //           result = await this.processSavingsDeposit(user, transaction, session);
// //           break;
// //         case 'investment':
// //           result = await this.processInvestmentPayment(user, transaction, session);
// //           break;
// //         default:
// //           throw new Error('Unknown payment purpose');
// //       }

// //       transaction.status = 'completed';
// //       await transaction.save({ session });

// //       await session.commitTransaction();
// //       return result;

// //     } catch (error) {
// //       await session.abortTransaction();
// //       throw error;
// //     } finally {
// //       session.endSession();
// //     }
// //   }

// //   private async processMembershipActivation(
// //     user: any,
// //     transaction: any,
// //     session: any
// //   ) {
// //     if (user.isMember) {
// //       throw new Error('Already a member');
// //     }

// //     // Update user to member
// //     user.isMember = true;
// //     user.memberSince = new Date();
// //     user.totalSavings += transaction.amount;
// //     user.availableBalance += transaction.amount;
// //     await user.save({ session });

// //     return {
// //       success: true,
// //       message: 'Membership activated successfully!',
// //       user: {
// //         isMember: user.isMember,
// //         memberSince: user.memberSince,
// //         totalSavings: user.totalSavings,
// //         availableBalance: user.availableBalance
// //       }
// //     };
// //   }

// //   private async processSavingsDeposit(
// //     user: any,
// //     transaction: any,
// //     session: any
// //   ) {
// //     if (!user.isMember) {
// //       throw new Error('Must be a member to save');
// //     }

// //     user.totalSavings += transaction.amount;
// //     user.availableBalance += transaction.amount;
// //     await user.save({ session });

// //     return {
// //       success: true,
// //       message: 'Deposit successful!',
// //       user: {
// //         totalSavings: user.totalSavings,
// //         availableBalance: user.availableBalance
// //       }
// //     };
// //   }

// //   private async processInvestmentPayment(
// //     user: any,
// //     transaction: any,
// //     session: any
// //   ) {
// //     if (!user.isMember) {
// //       throw new Error('Must be a member to invest');
// //     }

// //     const { investmentId, investmentType, expectedReturn } = transaction.metadata;

// //     if (user.availableBalance < transaction.amount) {
// //       throw new Error('Insufficient balance');
// //     }

// //     user.availableBalance -= transaction.amount;
// //     user.totalInvestments += transaction.amount;
// //     await user.save({ session });

// //     return {
// //       success: true,
// //       message: 'Investment payment confirmed!',
// //       user: {
// //         totalInvestments: user.totalInvestments,
// //         availableBalance: user.availableBalance
// //       }
// //     };
// //   }
// // }

// // shd-lib/services/mpesaPaymentService.ts
// import { initSTKPush, queryTransactionStatus } from '@/shd-lib/lib/mpesa';
// import { connectToDatabase } from '@/shd-lib/lib/mongodb';
// import Transaction from '@/shd-models/models/Transaction';
// import User from '@/shd-models/models/User';
// import mongoose from 'mongoose';

// export class MpesaPaymentService {
//   private userId: string;
//   private user: any;

//   constructor(userId: string) {
//     this.userId = userId;
//   }

//   private async getUser() {
//     if (!this.user) {
//       await connectToDatabase();
//       this.user = await User.findById(this.userId);
//     }
//     return this.user;
//   }

//   private generateReference(prefix: string): string {
//     return `${prefix}-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
//   }

//   async initiatePayment(
//     amount: number,
//     purpose: 'membership' | 'savings' | 'investment' | 'subscription',
//     metadata: any = {}
//   ): Promise<{ checkoutRequestId: string;  merchantRequestId: string; transactionId: string }> {
//     const user = await this.getUser();
//     if (!user) throw new Error('User not found');

//     // Generate reference based on purpose
//     const referencePrefix = purpose === 'membership' ? 'MEM' : 
//                            purpose === 'savings' ? 'SAV' : 'INV';
//     const accountReference = this.generateReference(referencePrefix);
//     const transactionId = `STK-${Date.now()}`;

//     // Create transaction record
//     const transaction = await Transaction.create({
//       transactionId: transactionId,
//       phoneNumber: user.phoneNumber,
//       amount: amount,
//       status: 'pending',
//       type: purpose, // 'membership', 'savings', or 'investment'
//       purpose: purpose,
//       userId: user._id,
//       accountReference: accountReference,
//       metadata: {
//         ...metadata,
//         userPhoneNumber: user.phoneNumber,
//         userEmail: user.email,
//         purpose: purpose,
//         amount: amount,
//         userName: user.name
//       }
//     });

//     try {
//       // Initiate STK Push
//       const response = await initSTKPush(
//         user.phoneNumber,
//         amount,
//         accountReference
//       );

//       // Update transaction with checkout request ID
//       transaction.checkoutRequestId = response.CheckoutRequestID;
//       transaction.transactionId = response.CheckoutRequestID;
//       transaction.metadata = {
//         ...transaction.metadata,
//         checkoutRequestId: response.CheckoutRequestID,
//         merchantRequestId: response.MerchantRequestID
//       };
//       await transaction.save();

//       return {
//         checkoutRequestId: response.CheckoutRequestID,
//         merchantRequestId: response.MerchantRequestID,
//         transactionId: transaction._id.toString()
//       };

//     } catch (error: any) {
//       // Update transaction as failed
//       transaction.status = 'failed';
//       transaction.errorMessage = error.message || 'Failed to initiate payment';
//       await transaction.save();
//       throw error;
//     }
//   }


// // shd-lib/services/mpesaPaymentService.ts - Add accountReference to transaction
// async initiatePaymentWithPhone(
//   amount: number,
//   purpose: 'membership' | 'savings' | 'investment' | 'advertisement' | 'subscription',
//   phoneNumber: string,
//   metadata: any = {}
// ): Promise<{ checkoutRequestId: string; merchantRequestId: string; transactionId: string }> {
//   const user = await this.getUser();
//   if (!user) throw new Error('User not found');

//   let cleanPhone = phoneNumber.replace(/[+\s]/g, '');
//   if (cleanPhone.startsWith('0')) {
//     cleanPhone = '254' + cleanPhone.substring(1);
//   }
//   if (!cleanPhone.startsWith('254')) {
//     cleanPhone = '254' + cleanPhone;
//   }

//   if (!/^254[0-9]{9}$/.test(cleanPhone)) {
//     throw new Error('Invalid phone number format');
//   }

//   // Generate reference based on purpose
//   const referencePrefix = purpose === 'membership' ? 'MEM' : 
//                          purpose === 'savings' ? 'SAV' : 'INV';
//   const accountReference = this.generateReference(referencePrefix);
//   const transactionId = `STK-${Date.now()}`;

//   // Create transaction record with BOTH checkoutRequestId and accountReference
//   const transaction = await Transaction.create({
//     transactionId: transactionId,
//     phoneNumber: cleanPhone,
//     amount: amount,
//     status: 'pending',
//     type: purpose,
//     purpose: purpose,
//     userId: user._id,
//     accountReference: accountReference, // IMPORTANT: Store for C2B callback matching
//     metadata: {
//       ...metadata,
//       userPhoneNumber: user.phoneNumber,
//       providedPhone: cleanPhone,
//       userEmail: user.email,
//       purpose: purpose,
//       amount: amount,
//       userName: user.name,
//       accountReference: accountReference // Also store in metadata
//     }
//   });

//   try {
//     // Initiate STK Push
//     const response = await initSTKPush(
//       cleanPhone,
//       amount,
//       accountReference
//     );

//     // Update transaction with checkout request ID
//     transaction.checkoutRequestId = response.CheckoutRequestID;
//     transaction.transactionId = response.CheckoutRequestID;
//     transaction.metadata = {
//       ...transaction.metadata,
//       checkoutRequestId: response.CheckoutRequestID,
//       merchantRequestId: response.MerchantRequestID
//     };
//     await transaction.save();

//     return {
//       checkoutRequestId: response.CheckoutRequestID,
//       merchantRequestId: response.MerchantRequestID,
//       transactionId: transaction._id.toString()
//     };

//   } catch (error: any) {
//     transaction.status = 'failed';
//     transaction.errorMessage = error.message || 'Failed to initiate payment';
//     await transaction.save();
//     throw error;
//   }
// }

// async queryPaymentStatus(
//   checkoutRequestId:string
// ): Promise<any>{

//   try {


//     const result =
//       await queryTransactionStatus(
//         checkoutRequestId
//       );


//     const transaction =
//       await Transaction.findOne({
//         checkoutRequestId
//       });



//     if(!transaction){

//       throw new Error(
//         "Transaction not found"
//       );

//     }



//     console.log(
//       "M-Pesa Result:",
//       result
//     );






//     if(result.ResultCode === 0){


//       transaction.status="success";

//       await this.handleSuccessfulPayment(
//         transaction._id.toString()
//       );


//       const items =
//         result.CallbackMetadata?.Item || [];


//       const receipt =
//         items.find(
//           (i:any)=>
//             i.Name==="MpesaReceiptNumber"
//         )?.Value;



//       transaction.receiptNumber =
//         receipt ||
//         transaction.receiptNumber;



//       transaction.metadata={
//         ...transaction.metadata,

//         mpesaReceipt:receipt,

//         callbackMetadata:
//           result.CallbackMetadata

//       };



//     }


//     else if(

//       result.ResultDesc
//       ?.toLowerCase()
//       .includes(
//         "still under processing"
//       )

//     ){

//       // VERY IMPORTANT
//       // DO NOT FAIL IT

//       transaction.status="pending";

//       transaction.errorMessage =
//         undefined;


//     }



//     else if(

//       result.ResultCode === 1032 ||
//       result.ResultCode === 1037

//     ){


//       transaction.status="failed";


//       transaction.errorMessage =
//         result.ResultDesc ||
//         "Payment cancelled";

//     }



//     else {


//       /*
//         Unknown responses stay pending
//         because callbacks are the source
//         of truth.
//       */


//       transaction.status="pending";


//     }



//     await transaction.save();



//     return {

//       status:
//         transaction.status,

//       message:
//         result.ResultDesc,

//       transaction

//     };


//   }

//   catch(error){

//     console.error(
//       "Payment query error:",
//       error
//     );

//     throw error;

//   }

// }

//   async handleSuccessfulPayment(transactionId: string): Promise<any> {
//     const session = await mongoose.startSession();
//     session.startTransaction();

//     try {
//       const transaction = await Transaction.findById(transactionId).session(session);
//       if (!transaction) throw new Error('Transaction not found');

//       const user = await User.findById(transaction.userId).session(session);
//       if (!user) throw new Error('User not found');

//       let result = {};

//       switch (transaction.type) {
//       case 'membership':
//         result = await this.processMembershipActivation(user, transaction, session);
//         break;

//       case 'savings':
//         result = await this.processSavingsDeposit(user, transaction, session);
//         break;

//       case 'investment':
//         result = await this.processInvestmentPayment(user, transaction, session);
//         break;

//       case 'advertisement':
//         result = await this.processAdvertisementPayment(user, transaction, session);
//         break;

//       default:
//         throw new Error(`Unknown transaction type: ${transaction.type}`);
//     }

//       // Mark transaction as completed
//       transaction.status = 'success';
//       await transaction.save({ session });

//       await session.commitTransaction();
//       return result;

//     } catch (error) {
//       await session.abortTransaction();
//       throw error;
//     } finally {
//       session.endSession();
//     }
//   }

//   private async processMembershipActivation(
//     user: any,
//     transaction: any,
//     session: any
//   ) {
//     if (user.isMember) {
//       throw new Error('Already a member');
//     }

//     // Update user to member
//     user.isMember = true;
//     user.memberSince = new Date();
//     user.totalSavings = (user.totalSavings || 0) + transaction.amount;
//     user.availableBalance = (user.availableBalance || 0) + transaction.amount;
//     await user.save({ session });

//     return {
//       success: true,
//       message: 'Membership activated successfully!',
//       user: {
//         isMember: user.isMember,
//         memberSince: user.memberSince,
//         totalSavings: user.totalSavings,
//         availableBalance: user.availableBalance
//       }
//     };
//   }

//   private async processSavingsDeposit(
//     user: any,
//     transaction: any,
//     session: any
//   ) {
//     if (!user.isMember) {
//       throw new Error('Must be a member to save');
//     }

//     user.totalSavings = (user.totalSavings || 0) + transaction.amount;
//     user.availableBalance = (user.availableBalance || 0) + transaction.amount;
//     await user.save({ session });

//     return {
//       success: true,
//       message: 'Deposit successful!',
//       user: {
//         totalSavings: user.totalSavings,
//         availableBalance: user.availableBalance
//       }
//     };
//   }

//   private async processAdvertisementPayment(
//   user: any,
//   transaction: any,
//   session: any
// ) {
//   const { adId } = transaction.metadata;

//   if (!adId) {
//     throw new Error('Advertisement ID missing');
//   }

//   const Advertisement = mongoose.model('Advertisement');

//   const advertisement = await Advertisement.findByIdAndUpdate(
//     adId,
//     {
//       paymentStatus: 'paid',
//       isActive: true
//     },
//     { 
//       session,
//       new: true
//     }
//   );

//   if (!advertisement) {
//     throw new Error('Advertisement not found');
//   }

//   return {
//     success: true,
//     message: 'Advertisement payment completed',
//     advertisement
//   };
// }

//   private async processInvestmentPayment(
//     user: any,
//     transaction: any,
//     session: any
//   ) {
//     if (!user.isMember) {
//       throw new Error('Must be a member to invest');
//     }

//     const { investmentId, investmentType, expectedReturn } = transaction.metadata;

//     // Check if user has enough balance (they should since we're processing payment)
//     if ((user.availableBalance || 0) < transaction.amount) {
//       throw new Error('Insufficient balance');
//     }

//     user.availableBalance = (user.availableBalance || 0) - transaction.amount;
//     user.totalInvestments = (user.totalInvestments || 0) + transaction.amount;
//     await user.save({ session });

//     // Update investment status to active
//     if (investmentId) {
//       const Investment = mongoose.model('Investment');
//       await Investment.findByIdAndUpdate(
//         investmentId,
//         { 
//           status: 'active',
//           startDate: new Date()
//         },
//         { session }
//       );
//     }

//     return {
//       success: true,
//       message: 'Investment payment confirmed!',
//       user: {
//         totalInvestments: user.totalInvestments,
//         availableBalance: user.availableBalance
//       }
//     };
//   }
// }


// // shd-lib/services/mpesaPaymentService.ts

// import { initSTKPush, queryTransactionStatus } from '@/shd-lib/lib/mpesa';
// import { connectToDatabase } from '@/shd-lib/lib/mongodb';
// import Transaction from '@/shd-models/models/Transaction';
// import User from '@/shd-models/models/User';
// import mongoose from 'mongoose';

// // TEMPORARY: Replace with actual org ID from auth context
// const DEFAULT_ORG_ID = 'your-org-id-here';

// export class MpesaPaymentService {
//   private userId: string;
//   private user: any;
//   private organizationId: string;

//   constructor(userId: string, organizationId?: string) {
//     this.userId = userId;
//     this.organizationId = organizationId || DEFAULT_ORG_ID;
//   }

//   private async getUser() {
//     if (!this.user) {
//       await connectToDatabase();
//       this.user = await User.findById(this.userId);
//     }
//     return this.user;
//   }

//   private generateReference(prefix: string): string {
//     return `${prefix}-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
//   }

//   async initiatePayment(
//     amount: number,
//     purpose: 'membership' | 'savings' | 'investment' | 'subscription' | 'advertisement',
//     metadata: any = {}
//   ): Promise<{ checkoutRequestId: string; merchantRequestId: string; transactionId: string }> {
//     const user = await this.getUser();
//     if (!user) throw new Error('User not found');

//     // Map purpose to Transaction model fields
//     const categoryMap: Record<string, string> = {
//       membership: 'membership',
//       savings: 'savings',
//       investment: 'investment',
//       subscription: 'subscription',
//       advertisement: 'advertisement'
//     };

//     const referencePrefix = purpose === 'membership' ? 'MEM' :
//                            purpose === 'savings' ? 'SAV' :
//                            purpose === 'investment' ? 'INV' :
//                            purpose === 'advertisement' ? 'ADS' : 'SUB';
//     const accountReference = this.generateReference(referencePrefix);
//     const internalTransactionId = `STK-${Date.now()}`;

//     // Create transaction record aligned with Transaction model
//     const transaction = await Transaction.create({
//       transactionId: internalTransactionId,
//       organizationId: new mongoose.Types.ObjectId(this.organizationId),
//       type: 'deposit', // Money coming into the platform
//       category: categoryMap[purpose] || 'other',
//       amount: amount,
//       currency: 'KES',
//       status: 'pending',
//       phoneNumber: user.phoneNumber,
//       accountReference: accountReference,
//       purpose: purpose,
//       metadata: {
//         ...metadata,
//         userId: user._id.toString(),
//         userPhoneNumber: user.phoneNumber,
//         userEmail: user.email,
//         purpose: purpose,
//         amount: amount,
//         userName: user.name,
//         accountReference: accountReference
//       }
//     });

//     try {
//       // Initiate STK Push
//       const response = await initSTKPush(
//         user.phoneNumber,
//         amount,
//         accountReference
//       );

//       // Update transaction with checkout request ID
//       transaction.checkoutRequestId = response.CheckoutRequestID;
//       transaction.metadata = {
//         ...transaction.metadata,
//         checkoutRequestId: response.CheckoutRequestID,
//         merchantRequestId: response.MerchantRequestID
//       };
//       await transaction.save();

//       return {
//         checkoutRequestId: response.CheckoutRequestID,
//         merchantRequestId: response.MerchantRequestID,
//         transactionId: transaction.transactionId // Return internal transaction ID, not _id
//       };

//     } catch (error: any) {
//       transaction.status = 'failed';
//       transaction.errorMessage = error.message || 'Failed to initiate payment';
//       await transaction.save();
//       throw error;
//     }
//   }

//   async initiatePaymentWithPhone(
//     amount: number,
//     purpose: 'membership' | 'savings' | 'investment' | 'advertisement' | 'subscription',
//     phoneNumber: string,
//     metadata: any = {}
//   ): Promise<{ checkoutRequestId: string; merchantRequestId: string; transactionId: string }> {
//     const user = await this.getUser();
//     if (!user) throw new Error('User not found');

//     let cleanPhone = phoneNumber.replace(/[+\s]/g, '');
//     if (cleanPhone.startsWith('0')) {
//       cleanPhone = '254' + cleanPhone.substring(1);
//     }
//     if (!cleanPhone.startsWith('254')) {
//       cleanPhone = '254' + cleanPhone;
//     }

//     if (!/^254[0-9]{9}$/.test(cleanPhone)) {
//       throw new Error('Invalid phone number format');
//     }

//     const categoryMap: Record<string, string> = {
//       membership: 'membership',
//       savings: 'savings',
//       investment: 'investment',
//       subscription: 'subscription',
//       advertisement: 'advertisement'
//     };

//     const referencePrefix = purpose === 'membership' ? 'MEM' :
//                            purpose === 'savings' ? 'SAV' :
//                            purpose === 'investment' ? 'INV' :
//                            purpose === 'advertisement' ? 'ADS' : 'SUB';
//     const accountReference = this.generateReference(referencePrefix);
//     const internalTransactionId = `STK-${Date.now()}`;

//     // Create transaction record aligned with Transaction model
//     const transaction = await Transaction.create({
//       transactionId: internalTransactionId,
//       organizationId: new mongoose.Types.ObjectId(this.organizationId),
//       type: 'deposit',
//       category: categoryMap[purpose] || 'other',
//       amount: amount,
//       currency: 'KES',
//       status: 'pending',
//       phoneNumber: cleanPhone,
//       accountReference: accountReference,
//       purpose: purpose,
//       metadata: {
//         ...metadata,
//         userId: user._id.toString(),
//         userPhoneNumber: user.phoneNumber,
//         providedPhone: cleanPhone,
//         userEmail: user.email,
//         purpose: purpose,
//         amount: amount,
//         userName: user.name,
//         accountReference: accountReference
//       }
//     });

//     try {
//       const response = await initSTKPush(
//         cleanPhone,
//         amount,
//         accountReference
//       );

//       transaction.checkoutRequestId = response.CheckoutRequestID;
//       transaction.metadata = {
//         ...transaction.metadata,
//         checkoutRequestId: response.CheckoutRequestID,
//         merchantRequestId: response.MerchantRequestID
//       };
//       await transaction.save();

//       return {
//         checkoutRequestId: response.CheckoutRequestID,
//         merchantRequestId: response.MerchantRequestID,
//         transactionId: transaction.transactionId
//       };

//     } catch (error: any) {
//       transaction.status = 'failed';
//       transaction.errorMessage = error.message || 'Failed to initiate payment';
//       await transaction.save();
//       throw error;
//     }
//   }

//   async queryPaymentStatus(checkoutRequestId: string): Promise<any> {
//     try {
//       const result = await queryTransactionStatus(checkoutRequestId);

//       const transaction = await Transaction.findOne({
//         checkoutRequestId
//       });

//       if (!transaction) {
//         throw new Error('Transaction not found');
//       }

//       console.log('M-Pesa Result:', result);

//       // Ensure metadata exists before spreading
//       const currentMetadata = transaction.metadata || {};

//       if (result.ResultCode === 0) {
//         transaction.status = 'success';
//         await this.handleSuccessfulPayment(transaction.id.toString());

//         const items = result.CallbackMetadata?.Item || [];
//         const receipt = items.find((i: any) => i.Name === 'MpesaReceiptNumber')?.Value;

//         transaction.receiptNumber = receipt || transaction.receiptNumber;
//         transaction.metadata = {
//           ...currentMetadata,
//           mpesaReceipt: receipt,
//           callbackMetadata: result.CallbackMetadata
//         };
//       } else if (result.ResultDesc?.toLowerCase().includes('still under processing')) {
//         transaction.status = 'pending';
//         transaction.errorMessage = undefined;
//       } else if (result.ResultCode === 1032 || result.ResultCode === 1037) {
//         transaction.status = 'failed';
//         transaction.errorMessage = result.ResultDesc || 'Payment cancelled';
//       } else {
//         transaction.status = 'pending';
//       }

//       await transaction.save();

//       return {
//         status: transaction.status,
//         message: result.ResultDesc,
//         transaction
//       };

//     } catch (error) {
//       console.error('Payment query error:', error);
//       throw error;
//     }
//   }

//   async handleSuccessfulPayment(transactionId: string): Promise<any> {
//     const session = await mongoose.startSession();
//     session.startTransaction();

//     try {
//       const transaction = await Transaction.findById(transactionId).session(session);
//       if (!transaction) throw new Error('Transaction not found');

//       // Get userId from metadata, not top-level
//       const metadata = transaction.metadata || {};
//       const userId = metadata.userId;
//       if (!userId) throw new Error('User ID not found in transaction metadata');

//       const user = await User.findById(userId).session(session);
//       if (!user) throw new Error('User not found');

//       let result = {};

//       switch (transaction.category) {
//         case 'membership':
//           result = await this.processMembershipActivation(user, transaction, session);
//           break;

//         case 'savings':
//           result = await this.processSavingsDeposit(user, transaction, session);
//           break;

//         case 'investment':
//           result = await this.processInvestmentPayment(user, transaction, session);
//           break;

//         case 'advertisement':
//           result = await this.processAdvertisementPayment(user, transaction, session);
//           break;

//         default:
//           throw new Error(`Unknown transaction category: ${transaction.category}`);
//       }

//       transaction.status = 'success';
//       await transaction.save({ session });

//       await session.commitTransaction();
//       return result;

//     } catch (error) {
//       await session.abortTransaction();
//       throw error;
//     } finally {
//       session.endSession();
//     }
//   }

//   private async processMembershipActivation(
//     user: any,
//     transaction: any,
//     session: any
//   ) {
//     if (user.isMember) {
//       throw new Error('Already a member');
//     }

//     user.isMember = true;
//     user.memberSince = new Date();
//     user.totalSavings = (user.totalSavings || 0) + transaction.amount;
//     user.availableBalance = (user.availableBalance || 0) + transaction.amount;
//     await user.save({ session });

//     return {
//       success: true,
//       message: 'Membership activated successfully!',
//       user: {
//         isMember: user.isMember,
//         memberSince: user.memberSince,
//         totalSavings: user.totalSavings,
//         availableBalance: user.availableBalance
//       }
//     };
//   }

//   private async processSavingsDeposit(
//     user: any,
//     transaction: any,
//     session: any
//   ) {
//     if (!user.isMember) {
//       throw new Error('Must be a member to save');
//     }

//     user.totalSavings = (user.totalSavings || 0) + transaction.amount;
//     user.availableBalance = (user.availableBalance || 0) + transaction.amount;
//     await user.save({ session });

//     return {
//       success: true,
//       message: 'Deposit successful!',
//       user: {
//         totalSavings: user.totalSavings,
//         availableBalance: user.availableBalance
//       }
//     };
//   }

//   private async processAdvertisementPayment(
//     user: any,
//     transaction: any,
//     session: any
//   ) {
//     const metadata = transaction.metadata || {};
//     const { adId } = metadata;

//     if (!adId) {
//       throw new Error('Advertisement ID missing');
//     }

//     const Advertisement = mongoose.model('Advertisement');

//     const advertisement = await Advertisement.findByIdAndUpdate(
//       adId,
//       {
//         paymentStatus: 'paid',
//         isActive: true
//       },
//       {
//         session,
//         new: true
//       }
//     );

//     if (!advertisement) {
//       throw new Error('Advertisement not found');
//     }

//     return {
//       success: true,
//       message: 'Advertisement payment completed',
//       advertisement
//     };
//   }

//   private async processInvestmentPayment(
//     user: any,
//     transaction: any,
//     session: any
//   ) {
//     if (!user.isMember) {
//       throw new Error('Must be a member to invest');
//     }

//     const metadata = transaction.metadata || {};
//     const { investmentId, investmentType, expectedReturn } = metadata;

//     if ((user.availableBalance || 0) < transaction.amount) {
//       throw new Error('Insufficient balance');
//     }

//     user.availableBalance = (user.availableBalance || 0) - transaction.amount;
//     user.totalInvestments = (user.totalInvestments || 0) + transaction.amount;
//     await user.save({ session });

//     if (investmentId) {
//       const Investment = mongoose.model('Investment');
//       await Investment.findByIdAndUpdate(
//         investmentId,
//         {
//           status: 'active',
//           startDate: new Date()
//         },
//         { session }
//       );
//     }

//     return {
//       success: true,
//       message: 'Investment payment confirmed!',
//       user: {
//         totalInvestments: user.totalInvestments,
//         availableBalance: user.availableBalance
//       }
//     };
//   }
// }


// shd-lib/services/mpesaPaymentService.ts

// import { initSTKPush, queryTransactionStatus } from '@/shd-lib/lib/mpesa';
// import { connectToDatabase } from '@/shd-lib/lib/mongodb';
// import Transaction from '@/shd-models/models/Transaction';
// import User from '@/shd-models/models/User';
// import Subscription from '@/shd-models/models/Subscription';
// import Vendor from '@/shd-models/models/Vendor';
// import mongoose from 'mongoose';

// type PaymentPurpose =
//   | 'membership'
//   | 'savings'
//   | 'investment'
//   | 'subscription'
//   | 'advertisement';

// export class MpesaPaymentService {
//   private userId: string;
//   private user: any;
//   private organizationId: string;

//   constructor(userId: string, organizationId?: string) {
//     if (!userId) {
//       throw new Error('MpesaPaymentService: userId is required');
//     }
//     if (!organizationId) {
//       throw new Error('MpesaPaymentService: organizationId is required');
//     }
//     if (!mongoose.Types.ObjectId.isValid(organizationId)) {
//       throw new Error(
//         `MpesaPaymentService: invalid organizationId "${organizationId}"`
//       );
//     }

//     this.userId = userId;
//     this.organizationId = organizationId;
//   }

//   private async getUser() {
//     if (!this.user) {
//       await connectToDatabase();
//       this.user = await User.findById(this.userId);
//     }
//     return this.user;
//   }

//   private generateReference(prefix: string): string {
//     return `${prefix}-${Date.now()}-${Math.random()
//       .toString(36)
//       .substring(2, 7)
//       .toUpperCase()}`;
//   }

//   private getReferencePrefix(purpose: PaymentPurpose): string {
//     switch (purpose) {
//       case 'membership':
//         return 'MEM';
//       case 'savings':
//         return 'SAV';
//       case 'investment':
//         return 'INV';
//       case 'advertisement':
//         return 'ADS';
//       case 'subscription':
//       default:
//         return 'SUB';
//     }
//   }

//   private normalizePhone(phoneNumber: string): string {
//     let cleanPhone = phoneNumber.replace(/[+\s]/g, '');
//     if (cleanPhone.startsWith('0')) {
//       cleanPhone = '254' + cleanPhone.substring(1);
//     }
//     if (!cleanPhone.startsWith('254')) {
//       cleanPhone = '254' + cleanPhone;
//     }
//     if (!/^254[0-9]{9}$/.test(cleanPhone)) {
//       throw new Error('Invalid phone number format');
//     }
//     return cleanPhone;
//   }

//   /**
//    * Initiate payment using the user's phone number on file.
//    *
//    * IMPORTANT: This method does NOT create a Transaction record.
//    * The caller (route/controller) is responsible for creating the
//    * Transaction document and passing its `transactionId` via metadata.
//    */
//   async initiatePayment(
//     amount: number,
//     purpose: PaymentPurpose,
//     metadata: any = {}
//   ): Promise<{
//     checkoutRequestId: string;
//     merchantRequestId: string;
//     transactionId: string;
//   }> {
//     const user = await this.getUser();
//     if (!user) throw new Error('User not found');

//     if (!user.phoneNumber) {
//       throw new Error('User has no phone number on file');
//     }

//     return this.initiatePaymentWithPhone(
//       amount,
//       purpose,
//       user.phoneNumber,
//       metadata
//     );
//   }

//   /**
//    * Initiate payment using a supplied phone number.
//    *
//    * IMPORTANT: This method does NOT create a Transaction record.
//    * The caller must create the Transaction first and pass
//    * `metadata.transactionId`. The same value is returned.
//    */
//   async initiatePaymentWithPhone(
//     amount: number,
//     purpose: PaymentPurpose,
//     phoneNumber: string,
//     metadata: any = {}
//   ): Promise<{
//     checkoutRequestId: string;
//     merchantRequestId: string;
//     transactionId: string;
//   }> {
//     const user = await this.getUser();
//     if (!user) throw new Error('User not found');

//     const cleanPhone = this.normalizePhone(phoneNumber);

//     const accountReference =
//       metadata.accountReference ||
//       this.generateReference(this.getReferencePrefix(purpose));

//     // ⚠️ Transaction is owned by the caller. We just pass through.
//     if (!metadata.transactionId) {
//       throw new Error(
//         'initiatePaymentWithPhone: metadata.transactionId is required. ' +
//           'Create the Transaction document before calling this method.'
//       );
//     }

//     const response = await initSTKPush(cleanPhone, amount, accountReference);

//     return {
//       checkoutRequestId: response.CheckoutRequestID,
//       merchantRequestId: response.MerchantRequestID,
//       transactionId: metadata.transactionId,
//     };
//   }

//   /**
//    * Query payment status and update the matching Transaction.
//    */
//   async queryPaymentStatus(checkoutRequestId: string): Promise<any> {
//     try {
//       const result = await queryTransactionStatus(checkoutRequestId);

//       const transaction = await Transaction.findOne({ checkoutRequestId });
//       if (!transaction) {
//         throw new Error('Transaction not found');
//       }

//       const currentMetadata = transaction.metadata || {};

//       if (result.ResultCode === 0) {
//         const items = result.CallbackMetadata?.Item || [];
//         const receipt = items.find(
//           (i: any) => i.Name === 'MpesaReceiptNumber'
//         )?.Value;

//         transaction.receiptNumber = receipt || transaction.receiptNumber;
//         transaction.metadata = {
//           ...currentMetadata,
//           mpesaReceipt: receipt,
//           callbackMetadata: result.CallbackMetadata,
//         };

//         // Handles post-payment side effects and marks status success.
//         await this.handleSuccessfulPayment(transaction.id.toString());
//       } else if (
//         result.ResultDesc?.toLowerCase().includes('still under processing')
//       ) {
//         transaction.status = 'pending';
//         transaction.errorMessage = undefined;
//         await transaction.save();
//       } else if (result.ResultCode === 1032 || result.ResultCode === 1037) {
//         transaction.status = 'failed';
//         transaction.errorMessage = result.ResultDesc || 'Payment cancelled';
//         await transaction.save();
//       } else {
//         transaction.status = 'pending';
//         await transaction.save();
//       }

//       // Re-read to reflect status set by handleSuccessfulPayment
//       const updated = await Transaction.findById(transaction._id);

//       return {
//         status: updated?.status,
//         message: result.ResultDesc,
//         transaction: updated,
//       };
//     } catch (error) {
//       console.error('Payment query error:', error);
//       throw error;
//     }
//   }

//   /**
//    * Handle a successful payment: run category-specific side effects
//    * and mark the transaction as success.
//    */
//   async handleSuccessfulPayment(transactionId: string): Promise<any> {
//     const session = await mongoose.startSession();
//     session.startTransaction();

//     try {
//       const transaction = await Transaction.findById(transactionId).session(
//         session
//       );
//       if (!transaction) throw new Error('Transaction not found');

//       const metadata = transaction.metadata || {};
//       const userId = metadata.userId;
//       if (!userId) {
//         throw new Error('User ID not found in transaction metadata');
//       }

//       const user = await User.findById(userId).session(session);
//       if (!user) throw new Error('User not found');

//       let result: any = { success: true };

//       switch (transaction.category) {
//         case 'membership':
//           result = await this.processMembershipActivation(
//             user,
//             transaction,
//             session
//           );
//           break;

//         case 'savings':
//           result = await this.processSavingsDeposit(
//             user,
//             transaction,
//             session
//           );
//           break;

//         case 'investment':
//           result = await this.processInvestmentPayment(
//             user,
//             transaction,
//             session
//           );
//           break;

//         case 'advertisement':
//           result = await this.processAdvertisementPayment(
//             user,
//             transaction,
//             session
//           );
//           break;

//         case 'subscription':
//           result = await this.processSubscriptionPayment(
//             user,
//             transaction,
//             session
//           );
//           break;

//         default:
//           throw new Error(
//             `Unknown transaction category: ${transaction.category}`
//           );
//       }

//       transaction.status = 'success';
//       await transaction.save({ session });

//       await session.commitTransaction();
//       return result;
//     } catch (error) {
//       await session.abortTransaction();
//       throw error;
//     } finally {
//       session.endSession();
//     }
//   }

//   // ─────────────────────────────────────────────
//   // Category processors
//   // ─────────────────────────────────────────────

//   private async processMembershipActivation(
//     user: any,
//     transaction: any,
//     session: any
//   ) {
//     if (user.isMember) {
//       throw new Error('Already a member');
//     }

//     user.isMember = true;
//     user.memberSince = new Date();
//     user.totalSavings = (user.totalSavings || 0) + transaction.amount;
//     user.availableBalance = (user.availableBalance || 0) + transaction.amount;
//     await user.save({ session });

//     return {
//       success: true,
//       message: 'Membership activated successfully!',
//       user: {
//         isMember: user.isMember,
//         memberSince: user.memberSince,
//         totalSavings: user.totalSavings,
//         availableBalance: user.availableBalance,
//       },
//     };
//   }

//   private async processSavingsDeposit(
//     user: any,
//     transaction: any,
//     session: any
//   ) {
//     if (!user.isMember) {
//       throw new Error('Must be a member to save');
//     }

//     user.totalSavings = (user.totalSavings || 0) + transaction.amount;
//     user.availableBalance = (user.availableBalance || 0) + transaction.amount;
//     await user.save({ session });

//     return {
//       success: true,
//       message: 'Deposit successful!',
//       user: {
//         totalSavings: user.totalSavings,
//         availableBalance: user.availableBalance,
//       },
//     };
//   }

//   private async processAdvertisementPayment(
//     user: any,
//     transaction: any,
//     session: any
//   ) {
//     const metadata = transaction.metadata || {};
//     const { adId } = metadata;

//     if (!adId) throw new Error('Advertisement ID missing');

//     const Advertisement = mongoose.model('Advertisement');

//     const advertisement = await Advertisement.findByIdAndUpdate(
//       adId,
//       { paymentStatus: 'paid', isActive: true },
//       { session, new: true }
//     );

//     if (!advertisement) throw new Error('Advertisement not found');

//     return {
//       success: true,
//       message: 'Advertisement payment completed',
//       advertisement,
//     };
//   }

//   private async processInvestmentPayment(
//     user: any,
//     transaction: any,
//     session: any
//   ) {
//     if (!user.isMember) {
//       throw new Error('Must be a member to invest');
//     }

//     const metadata = transaction.metadata || {};
//     const { investmentId } = metadata;

//     if ((user.availableBalance || 0) < transaction.amount) {
//       throw new Error('Insufficient balance');
//     }

//     user.availableBalance = (user.availableBalance || 0) - transaction.amount;
//     user.totalInvestments = (user.totalInvestments || 0) + transaction.amount;
//     await user.save({ session });

//     if (investmentId) {
//       const Investment = mongoose.model('Investment');
//       await Investment.findByIdAndUpdate(
//         investmentId,
//         { status: 'active', startDate: new Date() },
//         { session }
//       );
//     }

//     return {
//       success: true,
//       message: 'Investment payment confirmed!',
//       user: {
//         totalInvestments: user.totalInvestments,
//         availableBalance: user.availableBalance,
//       },
//     };
//   }

//   /**
//    * Activate (or renew) a vendor subscription.
//    * Reads `metadata.subscriptionId` and `metadata.vendorId`
//    * that the route attached to the transaction.
//    */
//   private async processSubscriptionPayment(
//     user: any,
//     transaction: any,
//     session: any
//   ) {
//     const metadata = transaction.metadata || {};
//     const { subscriptionId, vendorId } = metadata;

//     if (!subscriptionId || !vendorId) {
//       throw new Error(
//         'Subscription payment missing subscriptionId or vendorId in metadata'
//       );
//     }

//     const subscription = await Subscription.findById(subscriptionId).session(
//       session
//     );
//     if (!subscription) throw new Error('Subscription plan not found');

//     const VendorSubscription = mongoose.model('VendorSubscription');

//     const now = new Date();
//     const billingCycle = subscription.billingCycle || 'monthly';
//     const endDate = new Date(now);

//     if (billingCycle === 'yearly' || billingCycle === 'annual') {
//       endDate.setFullYear(endDate.getFullYear() + 1);
//     } else if (billingCycle === 'quarterly') {
//       endDate.setMonth(endDate.getMonth() + 3);
//     } else {
//       endDate.setMonth(endDate.getMonth() + 1);
//     }

//     // Upsert the vendor's subscription record
//     const vendorSubscription = await VendorSubscription.findOneAndUpdate(
//       { vendorId },
//       {
//         vendorId,
//         subscriptionId,
//         status: 'active',
//         startDate: now,
//         endDate,
//         autoRenew: true,
//         amountPaid: transaction.amount,
//         lastPaymentId: transaction._id,
//       },
//       { session, upsert: true, new: true }
//     );

//     return {
//       success: true,
//       message: 'Subscription activated successfully!',
//       subscription: vendorSubscription,
//     };
//   }
// }


// // shd-lib/lib/mpesaPaymentService.ts

// import { initSTKPush, queryTransactionStatus } from '@/shd-lib/lib/mpesa';
// import { connectToDatabase } from '@/shd-lib/lib/mongodb';
// import Transaction from '@/shd-models/models/Transaction';
// import User from '@/shd-models/models/User';
// import Subscription from '@/shd-models/models/Subscription';
// import Vendor from '@/shd-models/models/Vendor';
// import mongoose from 'mongoose';

// type PaymentPurpose =
//   | 'membership'
//   | 'savings'
//   | 'investment'
//   | 'subscription'
//   | 'advertisement';

// export class MpesaPaymentService {
//   private userId: string;
//   private user: any;
//   private organizationId: string;

//   constructor(userId: string, organizationId?: string) {

//     if (!userId) {
//       throw new Error('MpesaPaymentService: userId is required');
//     }
//     if (!organizationId) {
//       throw new Error('MpesaPaymentService: organizationId is required');
//     }
//     if (!mongoose.Types.ObjectId.isValid(organizationId)) {
//       throw new Error(
//         `MpesaPaymentService: invalid organizationId "${organizationId}"`
//       );
//     }

//     this.userId = userId;
//     this.organizationId = organizationId;
//   }

//   private async getUser() {
//     if (!this.user) {
//       await connectToDatabase();
//       this.user = await User.findById(this.userId);
//     }
//     return this.user;
//   }

//   private generateReference(prefix: string): string {
//     return `${prefix}-${Date.now()}-${Math.random()
//       .toString(36)
//       .substring(2, 7)
//       .toUpperCase()}`;
//   }

//   private getReferencePrefix(purpose: PaymentPurpose): string {
//     switch (purpose) {
//       case 'membership':
//         return 'MEM';
//       case 'savings':
//         return 'SAV';
//       case 'investment':
//         return 'INV';
//       case 'advertisement':
//         return 'ADS';
//       case 'subscription':
//       default:
//         return 'SUB';
//     }
//   }

//   private normalizePhone(phoneNumber: string): string {
//     let cleanPhone = phoneNumber.replace(/[+\s]/g, '');
//     if (cleanPhone.startsWith('0')) {
//       cleanPhone = '254' + cleanPhone.substring(1);
//     }
//     if (!cleanPhone.startsWith('254')) {
//       cleanPhone = '254' + cleanPhone;
//     }
//     if (!/^254[0-9]{9}$/.test(cleanPhone)) {
//       throw new Error('Invalid phone number format');
//     }
//     return cleanPhone;
//   }

//   /**
//    * Initiate payment using the user's phone number on file.
//    *
//    * IMPORTANT: This method does NOT create a Transaction record.
//    * The caller (route/controller) is responsible for creating the
//    * Transaction document and passing its `transactionId` via metadata.
//    */
//   async initiatePayment(
//     amount: number,
//     purpose: PaymentPurpose,
//     metadata: any = {}
//   ): Promise<{
//     checkoutRequestId: string;
//     merchantRequestId: string;
//     transactionId: string;
//   }> {
//     const user = await this.getUser();
//     if (!user) throw new Error('User not found');

//     if (!user.phoneNumber) {
//       throw new Error('User has no phone number on file');
//     }

//     return this.initiatePaymentWithPhone(
//       amount,
//       purpose,
//       user.phoneNumber,
//       metadata
//     );
//   }

//   /**
//    * Initiate payment using a supplied phone number.
//    *
//    * IMPORTANT: This method does NOT create a Transaction record.
//    * The caller must create the Transaction first and pass
//    * `metadata.transactionId`. The same value is returned.
//    */
//   async initiatePaymentWithPhone(
//     amount: number,
//     purpose: PaymentPurpose,
//     phoneNumber: string,
//     metadata: any = {}
//   ): Promise<{
//     checkoutRequestId: string;
//     merchantRequestId: string;
//     transactionId: string;
//   }> {
//     const user = await this.getUser();
//     if (!user) throw new Error('User not found');

//     const cleanPhone = this.normalizePhone(phoneNumber);

//     const accountReference =
//       metadata.accountReference ||
//       this.generateReference(this.getReferencePrefix(purpose));

//     // ⚠️ Transaction is owned by the caller. We just pass through.
//     if (!metadata.transactionId) {
//       throw new Error(
//         'initiatePaymentWithPhone: metadata.transactionId is required. ' +
//           'Create the Transaction document before calling this method.'
//       );
//     }

//     const response = await initSTKPush(cleanPhone, amount, accountReference);

//     // 🔧 FIX: persist the M-Pesa request IDs onto the Transaction here so
//     // status queries work even if the route forgets to do it. This is
//     // idempotent — the route's own update is harmless.
//     await Transaction.findByIdAndUpdate(metadata.transactionId, {
//       checkoutRequestId: response.CheckoutRequestID,
//       merchantRequestId: response.MerchantRequestID,
//     });

//     return {
//       checkoutRequestId: response.CheckoutRequestID,
//       merchantRequestId: response.MerchantRequestID,
//       transactionId: metadata.transactionId,
//     };
//   }

//   /**
//    * Query payment status and update the matching Transaction.
//    */
//   async queryPaymentStatus(checkoutRequestId: string): Promise<any> {
//     try {
//       const result = await queryTransactionStatus(checkoutRequestId);

//       const transaction = await Transaction.findOne({ checkoutRequestId });
//       if (!transaction) {
//         throw new Error('Transaction not found');
//       }

//       const currentMetadata = transaction.metadata || {};

//       if (result.ResultCode === 0) {
//         const items = result.CallbackMetadata?.Item || [];
//         const receipt = items.find(
//           (i: any) => i.Name === 'MpesaReceiptNumber'
//         )?.Value;

//         transaction.receiptNumber = receipt || transaction.receiptNumber;
//         transaction.metadata = {
//           ...currentMetadata,
//           mpesaReceipt: receipt,
//           callbackMetadata: result.CallbackMetadata,
//         };

//         // Handles post-payment side effects and marks status success.
//         await this.handleSuccessfulPayment(transaction.id.toString());
//       } else if (
//         result.ResultDesc?.toLowerCase().includes('still under processing')
//       ) {
//         transaction.status = 'pending';
//         transaction.errorMessage = undefined;
//         await transaction.save();
//       } else if (result.ResultCode === 1032 || result.ResultCode === 1037) {
//         transaction.status = 'failed';
//         transaction.errorMessage = result.ResultDesc || 'Payment cancelled';
//         await transaction.save();
//       } else {
//         transaction.status = 'pending';
//         await transaction.save();
//       }

//       // Re-read to reflect status set by handleSuccessfulPayment
//       const updated = await Transaction.findById(transaction._id);

//       return {
//         status: updated?.status,
//         message: result.ResultDesc,
//         transaction: updated,
//       };
//     } catch (error) {
//       console.error('Payment query error:', error);
//       throw error;
//     }
//   }

//   /**
//    * Handle a successful payment: run category-specific side effects
//    * and mark the transaction as success.
//    */
//   async handleSuccessfulPayment(transactionId: string): Promise<any> {
//     const session = await mongoose.startSession();
//     session.startTransaction();

//     try {
//       const transaction = await Transaction.findById(transactionId).session(
//         session
//       );
//       if (!transaction) throw new Error('Transaction not found');

//       const metadata = transaction.metadata || {};
//       const userId = metadata.userId;
//       if (!userId) {
//         throw new Error('User ID not found in transaction metadata');
//       }

//       const user = await User.findById(userId).session(session);
//       if (!user) throw new Error('User not found');

//       let result: any = { success: true };

//       switch (transaction.category) {
//         case 'membership':
//           result = await this.processMembershipActivation(
//             user,
//             transaction,
//             session
//           );
//           break;

//         case 'savings':
//           result = await this.processSavingsDeposit(
//             user,
//             transaction,
//             session
//           );
//           break;

//         case 'investment':
//           result = await this.processInvestmentPayment(
//             user,
//             transaction,
//             session
//           );
//           break;

//         case 'advertisement':
//           result = await this.processAdvertisementPayment(
//             user,
//             transaction,
//             session
//           );
//           break;

//         case 'subscription':
//           result = await this.processSubscriptionPayment(
//             user,
//             transaction,
//             session
//           );
//           break;

//         default:
//           throw new Error(
//             `Unknown transaction category: ${transaction.category}`
//           );
//       }

//       transaction.status = 'success';
//       await transaction.save({ session });

//       await session.commitTransaction();
//       return result;
//     } catch (error) {
//       await session.abortTransaction();
//       throw error;
//     } finally {
//       session.endSession();
//     }
//   }

//   // ─────────────────────────────────────────────
//   // Category processors
//   // ─────────────────────────────────────────────

//   private async processMembershipActivation(
//     user: any,
//     transaction: any,
//     session: any
//   ) {
//     if (user.isMember) {
//       throw new Error('Already a member');
//     }

//     user.isMember = true;
//     user.memberSince = new Date();
//     user.totalSavings = (user.totalSavings || 0) + transaction.amount;
//     user.availableBalance = (user.availableBalance || 0) + transaction.amount;
//     await user.save({ session });

//     return {
//       success: true,
//       message: 'Membership activated successfully!',
//       user: {
//         isMember: user.isMember,
//         memberSince: user.memberSince,
//         totalSavings: user.totalSavings,
//         availableBalance: user.availableBalance,
//       },
//     };
//   }

//   private async processSavingsDeposit(
//     user: any,
//     transaction: any,
//     session: any
//   ) {
//     if (!user.isMember) {
//       throw new Error('Must be a member to save');
//     }

//     user.totalSavings = (user.totalSavings || 0) + transaction.amount;
//     user.availableBalance = (user.availableBalance || 0) + transaction.amount;
//     await user.save({ session });

//     return {
//       success: true,
//       message: 'Deposit successful!',
//       user: {
//         totalSavings: user.totalSavings,
//         availableBalance: user.availableBalance,
//       },
//     };
//   }

//   private async processAdvertisementPayment(
//     user: any,
//     transaction: any,
//     session: any
//   ) {
//     const metadata = transaction.metadata || {};
//     const { adId } = metadata;

//     if (!adId) throw new Error('Advertisement ID missing');

//     const Advertisement = mongoose.model('Advertisement');

//     const advertisement = await Advertisement.findByIdAndUpdate(
//       adId,
//       { paymentStatus: 'paid', isActive: true },
//       { session, new: true }
//     );

//     if (!advertisement) throw new Error('Advertisement not found');

//     return {
//       success: true,
//       message: 'Advertisement payment completed',
//       advertisement,
//     };
//   }

//   private async processInvestmentPayment(
//     user: any,
//     transaction: any,
//     session: any
//   ) {
//     if (!user.isMember) {
//       throw new Error('Must be a member to invest');
//     }

//     const metadata = transaction.metadata || {};
//     const { investmentId } = metadata;

//     if ((user.availableBalance || 0) < transaction.amount) {
//       throw new Error('Insufficient balance');
//     }

//     user.availableBalance = (user.availableBalance || 0) - transaction.amount;
//     user.totalInvestments = (user.totalInvestments || 0) + transaction.amount;
//     await user.save({ session });

//     if (investmentId) {
//       const Investment = mongoose.model('Investment');
//       await Investment.findByIdAndUpdate(
//         investmentId,
//         { status: 'active', startDate: new Date() },
//         { session }
//       );
//     }

//     return {
//       success: true,
//       message: 'Investment payment confirmed!',
//       user: {
//         totalInvestments: user.totalInvestments,
//         availableBalance: user.availableBalance,
//       },
//     };
//   }

//   /**
//    * Activate (or renew) a vendor subscription.
//    * Reads `metadata.subscriptionId` and `metadata.vendorId`
//    * that the route attached to the transaction.
//    */
//   private async processSubscriptionPayment(
//     user: any,
//     transaction: any,
//     session: any
//   ) {
//     const metadata = transaction.metadata || {};
//     const { subscriptionId, vendorId } = metadata;

//     if (!subscriptionId || !vendorId) {
//       throw new Error(
//         'Subscription payment missing subscriptionId or vendorId in metadata'
//       );
//     }

//     const subscription = await Subscription.findById(subscriptionId).session(
//       session
//     );
//     if (!subscription) throw new Error('Subscription plan not found');

//     const VendorSubscription = mongoose.model('VendorSubscription');

//     const now = new Date();
//     const billingCycle = subscription.billingCycle || 'monthly';
//     const endDate = new Date(now);

//     if (billingCycle === 'yearly' || billingCycle === 'annual') {
//       endDate.setFullYear(endDate.getFullYear() + 1);
//     } else if (billingCycle === 'quarterly') {
//       endDate.setMonth(endDate.getMonth() + 3);
//     } else {
//       endDate.setMonth(endDate.getMonth() + 1);
//     }

//     const vendorSubscription = await VendorSubscription.findOneAndUpdate(
//       { vendorId },
//       {
//         vendorId,
//         subscriptionId,
//         status: 'active',
//         startDate: now,
//         endDate,
//         autoRenew: true,
//         amountPaid: transaction.amount,
//         lastPaymentId: transaction._id,
//       },
//       { session, upsert: true, new: true }
//     );

//     return {
//       success: true,
//       message: 'Subscription activated successfully!',
//       subscription: vendorSubscription,
//     };
//   }
// }


// shd-lib/lib/mpesaPaymentService.ts

import { initSTKPush, queryTransactionStatus } from '@/shd-lib/lib/mpesa';
import { connectToDatabase } from '@/shd-lib/lib/mongodb';
import Transaction from '@/shd-models/models/Transaction';
import User from '@/shd-models/models/User';
import Subscription from '@/shd-models/models/Subscription';
import Savings from '@/shd-models/models/Savings';           // ✅ NEW
import mongoose from 'mongoose';

type PaymentPurpose =
  | 'membership'
  | 'savings'
  | 'investment'
  | 'subscription'
  | 'advertisement';

export class MpesaPaymentService {
  private userId: string;
  private user: any;
  private organizationId: string;

  constructor(userId: string, organizationId?: string) {
    if (!userId) {
      throw new Error('MpesaPaymentService: userId is required');
    }
    if (!organizationId) {
      throw new Error('MpesaPaymentService: organizationId is required');
    }
    if (!mongoose.Types.ObjectId.isValid(organizationId)) {
      throw new Error(
        `MpesaPaymentService: invalid organizationId "${organizationId}"`
      );
    }

    this.userId = userId;
    this.organizationId = organizationId;
  }

  private async getUser() {
    if (!this.user) {
      await connectToDatabase();
      this.user = await User.findById(this.userId);
    }
    return this.user;
  }

  private generateReference(prefix: string): string {
    return `${prefix}-${Date.now()}-${Math.random()
      .toString(36)
      .substring(2, 7)
      .toUpperCase()}`;
  }

  private getReferencePrefix(purpose: PaymentPurpose): string {
    switch (purpose) {
      case 'membership':   return 'MEM';
      case 'savings':      return 'SAV';
      case 'investment':   return 'INV';
      case 'advertisement':return 'ADS';
      case 'subscription':
      default:             return 'SUB';
    }
  }

  private normalizePhone(phoneNumber: string): string {
    let cleanPhone = phoneNumber.replace(/[+\s]/g, '');
    if (cleanPhone.startsWith('0')) cleanPhone = '254' + cleanPhone.substring(1);
    if (!cleanPhone.startsWith('254')) cleanPhone = '254' + cleanPhone;
    if (!/^254[0-9]{9}$/.test(cleanPhone)) {
      throw new Error('Invalid phone number format');
    }
    return cleanPhone;
  }

  async initiatePayment(
    amount: number,
    purpose: PaymentPurpose,
    metadata: any = {}
  ): Promise<{
    checkoutRequestId: string;
    merchantRequestId: string;
    transactionId: string;
  }> {
    const user = await this.getUser();
    if (!user) throw new Error('User not found');
    if (!user.phoneNumber) throw new Error('User has no phone number on file');
    return this.initiatePaymentWithPhone(amount, purpose, user.phoneNumber, metadata);
  }

  // async initiatePaymentWithPhone(
  //   amount: number,
  //   purpose: PaymentPurpose,
  //   phoneNumber: string,
  //   metadata: any = {}
  // ): Promise<{
  //   checkoutRequestId: string;
  //   merchantRequestId: string;
  //   transactionId: string;
  // }> {
  //   const user = await this.getUser();
  //   if (!user) throw new Error('User not found');

  //   const cleanPhone = this.normalizePhone(phoneNumber);
  //   const accountReference =
  //     metadata.accountReference ||
  //     this.generateReference(this.getReferencePrefix(purpose));

  //   if (!metadata.transactionId) {
  //     throw new Error(
  //       'initiatePaymentWithPhone: metadata.transactionId is required. ' +
  //         'Create the Transaction document before calling this method.'
  //     );
  //   }

  //   const response = await initSTKPush(cleanPhone, amount, accountReference);

  //   // ✅ CHANGED: write `providerTransactionId` (a real schema field),
  //   // not `merchantRequestId` (which Mongoose silently drops).
  //   await Transaction.findByIdAndUpdate(metadata.transactionId, {
  //     checkoutRequestId: response.CheckoutRequestID,
  //     providerTransactionId: response.MerchantRequestID,
  //   });

  //   return {
  //     checkoutRequestId: response.CheckoutRequestID,
  //     merchantRequestId: response.MerchantRequestID,
  //     transactionId: metadata.transactionId,
  //   };
  // }

  async initiatePaymentWithPhone(
  amount: number,
  purpose: PaymentPurpose,
  phoneNumber: string,
  metadata: any = {}
): Promise<{
  checkoutRequestId: string;
  merchantRequestId: string;
  transactionId: string;
  accountReference: string;
}> {
  const user = await this.getUser();
  if (!user) throw new Error('User not found');

  const cleanPhone = this.normalizePhone(phoneNumber);

  // Reuse caller-provided reference if present, else generate.
  const accountReference =
    metadata.accountReference ||
    this.generateReference(this.getReferencePrefix(purpose));

  if (!metadata.transactionId) {
    throw new Error(
      'initiatePaymentWithPhone: metadata.transactionId is required.'
    );
  }

  const response = await initSTKPush(cleanPhone, amount, accountReference);

  // ✅ This is the line that was missing. Verify it exists in the deployed build.
  await Transaction.findByIdAndUpdate(metadata.transactionId, {
    checkoutRequestId: response.CheckoutRequestID,
    providerTransactionId: response.MerchantRequestID,
    accountReference,
  });

  return {
    checkoutRequestId: response.CheckoutRequestID,
    merchantRequestId: response.MerchantRequestID,
    transactionId: metadata.transactionId,
    accountReference,
  };
}

  async queryPaymentStatus(checkoutRequestId: string): Promise<any> {
    try {
      const result = await queryTransactionStatus(checkoutRequestId);

      const transaction = await Transaction.findOne({ checkoutRequestId });
      if (!transaction) throw new Error('Transaction not found');

      // ✅ CHANGED: terminal short-circuit. If the callback already marked
      // this transaction success, don't touch it. This prevents the poll
      // from re-running side effects.
      if (transaction.status === 'success' || transaction.status === 'failed') {
        return {
          status: transaction.status,
          message:
            transaction.status === 'success'
              ? 'Payment completed'
              : transaction.errorMessage || 'Payment failed',
          transaction,
        };
      }

      const currentMetadata = transaction.metadata || {};

      if (result.ResultCode === 0) {
        const items = result.CallbackMetadata?.Item || [];
        const receipt = items.find(
          (i: any) => i.Name === 'MpesaReceiptNumber'
        )?.Value;

        transaction.receiptNumber = receipt || transaction.receiptNumber;
        transaction.metadata = {
          ...currentMetadata,
          mpesaReceipt: receipt,
          callbackMetadata: result.CallbackMetadata,
        };

        await this.handleSuccessfulPayment(transaction.id.toString());
      } else if (
        result.ResultDesc?.toLowerCase().includes('still under processing')
      ) {
        transaction.status = 'pending';
        transaction.errorMessage = undefined;
        await transaction.save();
      } else if (result.ResultCode === 1032 || result.ResultCode === 1037) {
        transaction.status = 'failed';
        transaction.errorMessage = result.ResultDesc || 'Payment cancelled';
        await transaction.save();
      } else {
        transaction.status = 'pending';
        await transaction.save();
      }

      const updated = await Transaction.findById(transaction._id);

      return {
        status: updated?.status,
        message: result.ResultDesc,
        transaction: updated,
      };
    } catch (error) {
      console.error('Payment query error:', error);
      throw error;
    }
  }

  async handleSuccessfulPayment(transactionId: string): Promise<any> {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const transaction = await Transaction.findById(transactionId).session(session);
      if (!transaction) throw new Error('Transaction not found');

      // ✅ CHANGED: idempotency guard. If the callback or a previous poll
      // already credited this transaction, do not run side effects again.
      if (transaction.status === 'success') {
        await session.abortTransaction();
        return { success: true, alreadyProcessed: true };
      }

      const metadata = transaction.metadata || {};
      const userId = metadata.userId;
      if (!userId) {
        throw new Error('User ID not found in transaction metadata');
      }

      const user = await User.findById(userId).session(session);
      if (!user) throw new Error('User not found');

      let result: any = { success: true };

      switch (transaction.category) {
        case 'membership':
          result = await this.processMembershipActivation(user, transaction, session);
          break;

        case 'savings':
          result = await this.processSavingsDeposit(user, transaction, session);
          break;

        case 'investment':
          result = await this.processInvestmentPayment(user, transaction, session);
          break;

        case 'advertisement':
          result = await this.processAdvertisementPayment(user, transaction, session);
          break;

        case 'subscription':
          result = await this.processSubscriptionPayment(user, transaction, session);
          break;

        default:
          throw new Error(
            `Unknown transaction category: ${transaction.category}`
          );
      }

      transaction.status = 'success';
      await transaction.save({ session });

      await session.commitTransaction();
      return result;
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  // ─────────────────────────────────────────────
  // Category processors
  // ─────────────────────────────────────────────

  private async processMembershipActivation(
    user: any,
    transaction: any,
    session: any
  ) {
    if (user.isMember) {
      // ✅ CHANGED: idempotent — don't throw if already a member,
      // just let the transaction pass.
      return {
        success: true,
        message: 'Already a member',
        user: {
          isMember: true,
          memberSince: user.memberSince,
          totalSavings: user.totalSavings,
          availableBalance: user.availableBalance,
        },
      };
    }

    user.isMember = true;
    user.memberSince = new Date();
    user.totalSavings = (user.totalSavings || 0) + transaction.amount;
    user.availableBalance = (user.availableBalance || 0) + transaction.amount;
    await user.save({ session });

    return {
      success: true,
      message: 'Membership activated successfully!',
      user: {
        isMember: user.isMember,
        memberSince: user.memberSince,
        totalSavings: user.totalSavings,
        availableBalance: user.availableBalance,
      },
    };
  }

  // //private async processSavingsDeposit(
  //   user: any,
  //   transaction: any,
  //   session: any
  // ) {
  //   if (!user.isMember) throw new Error('Must be a member to save');

  //   // ✅ CHANGED: bump the user's aggregate totals.
  //   user.totalSavings = (user.totalSavings || 0) + transaction.amount;
  //   user.availableBalance = (user.availableBalance || 0) + transaction.amount;
  //   await user.save({ session });

  //   // ✅ NEW: create the Savings row that the dashboard's "Recent Activity"
  //   // and "Savings History" tabs read from. The unique index on
  //   // checkoutRequestId means we can safely upsert — if the callback and
  //   // the poll race, only one row is created.
  //   const metadata = transaction.metadata || {};
  //   try {
  //     await Savings.findOneAndUpdate(
  //       { checkoutRequestId: transaction.checkoutRequestId },
  //       {
  //         $setOnInsert: {
  //           userId: user._id,
  //           organizationId: transaction.organizationId,
  //           amount: transaction.amount,
  //           type: 'deposit',
  //           description: metadata.description || 'Savings deposit',
  //           status: 'success',
  //           transactionId: transaction.transactionId,
  //           checkoutRequestId: transaction.checkoutRequestId,
  //           receiptNumber: transaction.receiptNumber,
  //           metadata,
  //         },
  //       },
  //       { upsert: true, new: true, session }
  //     );
  //   } catch (err: any) {
  //     // E11000 = duplicate key. That means another worker already inserted
  //     // the Savings row for this checkout. That's fine — treat as success.
  //     if (err?.code !== 11000) throw err;
  //   }

  //   return {
  //     success: true,
  //     message: 'Deposit successful!',
  //     user: {
  //       totalSavings: user.totalSavings,
  //       availableBalance: user.availableBalance,
  //     },
  //   };
  // }


//   private async processSavingsDeposit(
//   user: any,
//   transaction: any,
//   session: any
// ) {
//   if (!user.isMember) throw new Error('Must be a member to save');

//   user.totalSavings = (user.totalSavings || 0) + transaction.amount;
//   user.availableBalance = (user.availableBalance || 0) + transaction.amount;
//   await user.save({ session });

//   const metadata = transaction.metadata || {};

//   // reference is required + unique in the schema
//   const reference =
//     metadata.reference ||
//     `SAV-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

//   try {
//     await Savings.findOneAndUpdate(
//       { checkoutRequestId: transaction.checkoutRequestId },
//       {
//         $setOnInsert: {
//           userId: user._id,
//           organizationId: transaction.organizationId,
//           amount: transaction.amount,
//           type: 'deposit',
//           description: metadata.description || 'Savings deposit',
//           // ✅ schema enum is 'completed', not 'success'
//           status: 'completed',
//           reference,
//           // ✅ schema field is an ObjectId ref to Transaction
//           transactionId: transaction._id,
//           checkoutRequestId: transaction.checkoutRequestId,
//           receiptNumber: transaction.receiptNumber,
//           metadata,
//         },
//       },
//       { upsert: true, new: true, session }
//     );
//   } catch (err: any) {
//     // E11000 = another worker (callback vs poll) already inserted this row.
//     // That's fine — treat as success.
//     if (err?.code !== 11000) throw err;
//   }

//   return {
//     success: true,
//     message: 'Deposit successful!',
//     user: {
//       totalSavings: user.totalSavings,
//       availableBalance: user.availableBalance,
//     },
//   };
// }


private async processSavingsDeposit(
  user: any,
  transaction: any,
  session: any
) {
  if (!user.isMember) throw new Error('Must be a member to save');

  const FEE_TARGET = 500;

  const currentPaid = user.membershipFeePaid || 0;
  const remainingFee = Math.max(0, FEE_TARGET - currentPaid);
  const feePortion = Math.min(remainingFee, transaction.amount);
  const creditedAmount = transaction.amount - feePortion;

  user.membershipFeePaid = currentPaid + feePortion;
  if (user.membershipFeePaid >= FEE_TARGET) {
    user.membershipFeeCompleted = true;
  }
  user.totalSavings = (user.totalSavings || 0) + creditedAmount;
  user.availableBalance = (user.availableBalance || 0) + creditedAmount;
  await user.save({ session });

  const metadata = transaction.metadata || {};
  const reference =
    metadata.reference ||
    `SAV-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

  // Deposit ledger row (full amount, for audit)
  try {
    await Savings.findOneAndUpdate(
      { checkoutRequestId: transaction.checkoutRequestId },
      {
        $setOnInsert: {
          userId: user._id,
          organizationId: transaction.organizationId,
          amount: transaction.amount,
          type: 'deposit',
          description: metadata.description || 'Savings deposit',
          status: 'completed',
          reference,
          transactionId: transaction._id,
          checkoutRequestId: transaction.checkoutRequestId,
          receiptNumber: transaction.receiptNumber,
          metadata: {
            ...metadata,
            feePortion,
            creditedAmount,
            membershipFeePaid: user.membershipFeePaid,
            membershipFeeCompleted: user.membershipFeeCompleted,
          },
        },
      },
      { upsert: true, new: true, session }
    );
  } catch (err: any) {
    if (err?.code !== 11000) throw err;
  }

  // Separate ledger row for the fee portion (visible in history)
  if (feePortion > 0) {
    try {
      await Savings.create(
        [
          {
            userId: user._id,
            organizationId: transaction.organizationId,
            amount: feePortion,
            type: 'withdrawal',
            description: 'Membership activation fee (non-refundable)',
            status: 'completed',
            reference: `FEE-${transaction.transactionId}-${Date.now()}`,
            transactionId: transaction._id,
            metadata: {
              kind: 'membership_fee',
              parentCheckoutRequestId: transaction.checkoutRequestId,
              cumulativeFeePaid: user.membershipFeePaid,
            },
          },
        ],
        { session }
      );
    } catch (err: any) {
      if (err?.code !== 11000) throw err;
    }
  }

  return {
    success: true,
    message:
      feePortion > 0
        ? `Deposit successful. KSh ${feePortion} applied to activation fee ` +
          `(${user.membershipFeePaid}/500). KSh ${creditedAmount} credited to savings.`
        : 'Deposit successful!',
    user: {
      totalSavings: user.totalSavings,
      availableBalance: user.availableBalance,
      membershipFeePaid: user.membershipFeePaid,
      membershipFeeCompleted: user.membershipFeeCompleted,
    },
    feePortion,
    creditedAmount,
  };
}

  private async processAdvertisementPayment(user: any, transaction: any, session: any) {
    const metadata = transaction.metadata || {};
    const { adId } = metadata;
    if (!adId) throw new Error('Advertisement ID missing');

    const Advertisement = mongoose.model('Advertisement');
    const advertisement = await Advertisement.findByIdAndUpdate(
      adId,
      { paymentStatus: 'paid', isActive: true },
      { session, new: true }
    );
    if (!advertisement) throw new Error('Advertisement not found');
    return { success: true, message: 'Advertisement payment completed', advertisement };
  }

  private async processInvestmentPayment(user: any, transaction: any, session: any) {
    if (!user.isMember) throw new Error('Must be a member to invest');

    const metadata = transaction.metadata || {};
    const { investmentId } = metadata;

    if ((user.availableBalance || 0) < transaction.amount) {
      throw new Error('Insufficient balance');
    }

    user.availableBalance = (user.availableBalance || 0) - transaction.amount;
    user.totalInvestments = (user.totalInvestments || 0) + transaction.amount;
    await user.save({ session });

    if (investmentId) {
      const Investment = mongoose.model('Investment');
      await Investment.findByIdAndUpdate(
        investmentId,
        { status: 'active', startDate: new Date() },
        { session }
      );
    }

    return {
      success: true,
      message: 'Investment payment confirmed!',
      user: {
        totalInvestments: user.totalInvestments,
        availableBalance: user.availableBalance,
      },
    };
  }

  private async processSubscriptionPayment(user: any, transaction: any, session: any) {
    const metadata = transaction.metadata || {};
    const { subscriptionId, vendorId } = metadata;
    if (!subscriptionId || !vendorId) {
      throw new Error(
        'Subscription payment missing subscriptionId or vendorId in metadata'
      );
    }

    const subscription = await Subscription.findById(subscriptionId).session(session);
    if (!subscription) throw new Error('Subscription plan not found');

    const VendorSubscription = mongoose.model('VendorSubscription');
    const now = new Date();
    const billingCycle = subscription.billingCycle || 'monthly';
    const endDate = new Date(now);

    if (billingCycle === 'yearly' || billingCycle === 'annual') {
      endDate.setFullYear(endDate.getFullYear() + 1);
    } else if (billingCycle === 'quarterly') {
      endDate.setMonth(endDate.getMonth() + 3);
    } else {
      endDate.setMonth(endDate.getMonth() + 1);
    }

    const vendorSubscription = await VendorSubscription.findOneAndUpdate(
      { vendorId },
      {
        vendorId,
        subscriptionId,
        status: 'active',
        startDate: now,
        endDate,
        autoRenew: true,
        amountPaid: transaction.amount,
        lastPaymentId: transaction._id,
      },
      { session, upsert: true, new: true }
    );

    return {
      success: true,
      message: 'Subscription activated successfully!',
      subscription: vendorSubscription,
    };
  }
}