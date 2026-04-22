import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

admin.initializeApp();
const db = admin.firestore();

// Lắng nghe sự kiện: Bất cứ khi nào BÁO GIÁ bị thay đổi
export const logQuoteUpdates = functions.firestore
  .document("quotes/{quoteId}")
  .onUpdate(async (change, context) => {
    const newValue = change.after.data();
    const previousValue = change.before.data();
    const quoteId = context.params.quoteId;

    // Nếu trạng thái (status) thay đổi
    if (newValue.status !== previousValue.status) {
      await db.collection("auditLogs").add({
        projectId: newValue.projectId, 
        targetId: quoteId,
        targetType: "QUOTE",
        action: "STATUS_CHANGE",
        description: `Báo giá đã chuyển từ [${previousValue.status}] sang [${newValue.status}]`,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
      });
    }
    return null;
  });