// // app/api/callback/services/membership.service.ts

// import mongoose from 'mongoose';
// import User from '@/shd-models/models/User';
// import Savings from '@/shd-models/models/Savings';
// import { TransactionDocument, PaymentResult } from '../types';
// import { BasePaymentService } from './payment.service';
// import { generateReference } from '../utils/helpers';
// import { createLogger } from '../utils/logger';

// const logger = createLogger('MembershipPaymentService');

// /**
//  * Service for processing membership activation payments
//  */
// export class MembershipPaymentService extends BasePaymentService {
//   /**
//    * Process membership activation payment
//    */
//   async processPayment(
//     transaction: TransactionDocument,
//     receiptNumber: string
//   ): Promise<PaymentResult> {
//     return this.executeTransaction(async (session) => {
//       try {
//         const user = await User.findById(transaction.userId).session(session);

//         if (!user) {
//           throw new Error('User not found');
//         }

//         // Prevent duplicate activation
//         if (user.isMember) {
//           logger.warn(`${user.name} already activated membership`);
//           await this.markTransactionSuccess(transaction, receiptNumber, {}, session);
//           return { success: true, message: 'User already a member' };
//         }

//         // Create savings record
//         const reference = generateReference('MEM');
//         await Savings.create([{
//           userId: user._id,
//           amount: transaction.amount,
//           type: 'deposit',
//           description: 'Initial membership deposit',
//           status: 'completed',
//           reference,
//           transactionId: transaction._id
//         }], { session });

//         // Activate membership
//         user.isMember = true;
//         user.memberSince = new Date();
//         user.totalSavings = (user.totalSavings || 0) + transaction.amount;
//         user.availableBalance = (user.availableBalance || 0) + transaction.amount;
//         await user.save({ session });

//         // Update transaction
//         await this.markTransactionSuccess(transaction, receiptNumber, {
//           activatedAt: new Date()
//         }, session);

//         logger.info(`Membership activated for ${user.name}`);
//         return { success: true, data: { user: user._id } };
//       } catch (error) {
//         logger.error('Membership activation failed:', error);
//         return { success: false, message: error instanceof Error ? error.message : 'Unknown error' };
//       }
//     });
//   }
// }

// app/api/callback/services/membership.service.ts

// import mongoose from 'mongoose';
// import User from '@/shd-models/models/User';
// import Savings from '@/shd-models/models/Savings';
// import { TransactionDocument, PaymentResult } from '../types';
// import { BasePaymentService } from './payment.service';
// import { generateReference } from '../utils/helpers';
// import { createLogger } from '../utils/logger';

// const logger = createLogger('MembershipPaymentService');

// /**
//  * Service for processing membership activation payments
//  */
// export class MembershipPaymentService extends BasePaymentService {
//   /**
//    * Process membership activation payment
//    */
//   async processPayment(
//     transaction: TransactionDocument,
//     receiptNumber: string
//   ): Promise<PaymentResult> {
//     return this.executeTransaction(async (session) => {
//       try {
//         // Ensure metadata exists
//         const metadata = transaction.metadata || {};

//         // Get userId from metadata (not top-level)
//         const userId = metadata.userId;
//         if (!userId) {
//           throw new Error('User ID not found in transaction metadata');
//         }

//         const user = await User.findById(userId).session(session);

//         if (!user) {
//           throw new Error('User not found');
//         }

//         // Prevent duplicate activation
//         if (user.isMember) {
//           logger.warn(`${user.name || user.email || userId} already activated membership`);
//           await this.markTransactionSuccess(transaction, receiptNumber, {}, session);
//           return { success: true, message: 'User already a member' };
//         }

//         // Create savings record
//         const reference = generateReference('MEM');
//         await Savings.create([{
//           userId: user._id,
//           amount: transaction.amount,
//           type: 'deposit',
//           description: 'Initial membership deposit',
//           status: 'completed',
//           reference,
//           transactionId: transaction._id
//         }], { session });

//         // Activate membership
//         user.isMember = true;
//         user.memberSince = new Date();
//         user.totalSavings = (user.totalSavings || 0) + transaction.amount;
//         user.availableBalance = (user.availableBalance || 0) + transaction.amount;
//         await user.save({ session });

//         // Update transaction
//         await this.markTransactionSuccess(transaction, receiptNumber, {
//           activatedAt: new Date()
//         }, session);

//         logger.info(`Membership activated for ${user.name || user.email || userId}`);
//         return { success: true, data: { user: user._id } };
//       } catch (error) {
//         logger.error('Membership activation failed:', error);
//         return { success: false, message: error instanceof Error ? error.message : 'Unknown error' };
//       }
//     });
//   }
// }


// // app/api/callback/services/membership.service.ts
// import mongoose from 'mongoose';
// import User from '@/shd-models/models/User';
// import Savings from '@/shd-models/models/Savings';
// import Transaction from '@/shd-models/models/Transaction';
// import { TransactionDocument, PaymentResult } from '../types';
// import { BasePaymentService } from './payment.service';
// import { generateReference } from '../utils/helpers';
// import { createLogger } from '../utils/logger';

// const logger = createLogger('MembershipPaymentService');

// export class MembershipPaymentService extends BasePaymentService {
//   async processPayment(
//     transaction: TransactionDocument,
//     receiptNumber: string
//   ): Promise<PaymentResult> {
//     return this.executeTransaction(async (session) => {
//       // Re-fetch the transaction INSIDE the session so .save({ session })
//       // doesn't throw "does not match any in-progress transactions".
//       const txn = await Transaction.findById(transaction._id).session(session);
//       if (!txn) throw new Error('Transaction vanished');

//       // Idempotency: if a previous run already activated, just mark success.
//       if (txn.status === 'success') {
//         return { success: true, message: 'Transaction already processed' };
//       }

//       const metadata = txn.metadata || {};
//       const userId = metadata.userId;
//       if (!userId) throw new Error('User ID not found in transaction metadata');

//       const user = await User.findById(userId).session(session);
//       if (!user) throw new Error('User not found');

//       if (user.isMember) {
//         // Already a member — mark the transaction success, no double-credit.
//         await this.markTransactionSuccess(txn, receiptNumber, {}, session);
//         logger.info(`User ${user._id} already a member; marked tx success`);
//         return { success: true, message: 'User already a member' };
//       }

//       // ✅ organizationId is REQUIRED here — Savings schema requires it.
//       const reference = generateReference('MEM');
//       await Savings.create(
//         [
//           {
//             userId: user._id,
//             organizationId: txn.organizationId,   // ← was missing
//             amount: txn.amount,
//             type: 'deposit',
//             description: 'Initial membership deposit',
//             status: 'completed',
//             reference,
//             transactionId: txn._id,
//             receiptNumber,
//             checkoutRequestId: txn.checkoutRequestId,
//           },
//         ],
//         { session }
//       );

//       // ✅ Activate membership AND record the KSh 500 fee completion.
//       user.isMember = true;
//       user.memberSince = new Date();
//       user.membershipFeePaid = 500;
//       user.membershipFeeCompleted = true;
//       user.totalSavings = (user.totalSavings || 0) + txn.amount;
//       user.availableBalance = (user.availableBalance || 0) + txn.amount;
//       await user.save({ session });

//       await this.markTransactionSuccess(
//         txn,
//         receiptNumber,
//         { activatedAt: new Date() },
//         session
//       );

//       logger.info(
//         `Membership activated: user=${user._id} amount=${txn.amount} receipt=${receiptNumber}`
//       );
//       return { success: true, data: { user: user._id } };
//     });
//   }
// }


// app/api/callback/services/membership.service.ts
import User from '@/shd-models/models/User';
import Savings from '@/shd-models/models/Savings';
import Transaction from '@/shd-models/models/Transaction';
import { TransactionDocument, PaymentResult } from '../types';
import { BasePaymentService } from './payment.service';
import { generateReference } from '../utils/helpers';
import { createLogger } from '../utils/logger';

const logger = createLogger('MembershipPaymentService');

export class MembershipPaymentService extends BasePaymentService {
  async processPayment(
    transaction: TransactionDocument,
    receiptNumber: string
  ): Promise<PaymentResult> {
    return this.executeTransaction(async (session) => {
      // Re-fetch inside the session so .save({ session }) is valid.
      const txn = await Transaction.findById(transaction._id).session(session);
      if (!txn) throw new Error('Transaction vanished');

      // Idempotency: transaction already terminal.
      if (txn.status === 'success') {
        logger.info(`Membership tx ${txn._id} already success — skipping`);
        return { success: true, message: 'Transaction already processed' };
      }

      const metadata = txn.metadata || {};
      const userId = metadata.userId;
      if (!userId) throw new Error('User ID not found in transaction metadata');

      const user = await User.findById(userId).session(session);
      if (!user) throw new Error('User not found');

      // User already a member — just mark the tx success, no double credit.
      if (user.isMember) {
        await this.markTransactionSuccess(txn, receiptNumber, {}, session);
        logger.info(`User ${user._id} already a member; marked tx success`);
        return { success: true, message: 'User already a member' };
      }

      // Create the savings ledger row.
      // organizationId is REQUIRED — Savings schema requires it.
      const reference = generateReference('MEM');
      await Savings.create(
        [
          {
            userId: user._id,
            organizationId: txn.organizationId,
            amount: txn.amount,
            type: 'deposit',
            description: 'Initial membership deposit',
            status: 'completed',
            reference,
            transactionId: txn._id,
            receiptNumber,
            checkoutRequestId: txn.checkoutRequestId,
          },
        ],
        { session }
      );

      // Activate membership + record the KSh 500 fee completion.
      user.isMember = true;
      user.memberSince = new Date();
      user.membershipFeePaid = 500;
      user.membershipFeeCompleted = true;
      user.totalSavings = (user.totalSavings || 0) + txn.amount;
      user.availableBalance = (user.availableBalance || 0) + txn.amount;
      await user.save({ session });

      await this.markTransactionSuccess(
        txn,
        receiptNumber,
        { activatedAt: new Date(), activatedBy: 'membership_service' },
        session
      );

      logger.info(
        `Membership activated: user=${user._id} amount=${txn.amount} receipt=${receiptNumber}`
      );
      return { success: true, data: { user: user._id } };
    });
  }
}