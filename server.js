import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import admin from "firebase-admin";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const serviceAccount = require("./service-account.json");

// =============================
// 🔐 Firebase Admin Init
// =============================
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

// =============================
// 🚀 Express Setup
// =============================
const app = express();
app.use(cors());
app.use(bodyParser.json());

// =============================
// 🧠 TEMP STORAGE (UID → TOKEN)
// =============================
const userTokens = {};

// =====================================================
// ✅ 1. SAVE TOKEN (Login → Mapping)
// =====================================================
//  app.post("/save-token", async (req, res) => {
// //   try {
// //     const authHeader = req.headers.authorization;

// //     if (!authHeader) {
// //       return res.status(401).send("No Authorization header");
// //     }

// //     const idToken = authHeader.split("Bearer ")[1];

// //     // 🔐 Verify Firebase user
// //     const decoded = await admin.auth().verifyIdToken(idToken);
// //     const uid = decoded.uid;

// //     const { fcmToken } = req.body;

// //     if (!fcmToken) {
// //       return res.status(400).send("No FCM token provided");
// //     }

// //     // ✅ Store mapping
// //     userTokens[uid] = fcmToken;

// //     console.log("✅ TOKEN MAPPED:");
// //     console.log({ uid, fcmToken });

// //     res.send({ success: true });

// //   } catch (err) {
// //     console.error("❌ SAVE TOKEN ERROR:", err);
// //     res.status(500).send("Error saving token");
// //   }
// });
app.post("/save-token", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).send("No Authorization header");
    }

    const idToken = authHeader.split("Bearer ")[1];
    const decoded = await admin.auth().verifyIdToken(idToken);
    const uid = decoded.uid;

    const { fcmToken } = req.body;

    if (!fcmToken) {
      return res.status(400).send("No FCM token provided");
    }

    // ✅ MULTI-DEVICE SUPPORT
    if (!userTokens[uid]) {
      userTokens[uid] = [];
    }

    // avoid duplicates
 // 🔥 Always keep only latest tokens (clean duplicates)
userTokens[uid] = userTokens[uid].filter(t => t !== fcmToken);

// Add latest token
userTokens[uid].push(fcmToken);

    console.log("✅ TOKENS MAPPED:");
    console.log(uid, userTokens[uid]);

    res.send({ success: true });

  } catch (err) {
    console.error("❌ SAVE TOKEN ERROR:", err);
    res.status(500).send("Error saving token");
  }
});
// =====================================================
// ✅ 2. SEND NOTIFICATION TO USER (MAIN API)
// =====================================================
// app.post("/send-to-user", async (req, res) => {
//   try {
//     const { uid, title, body } = req.body;

//     const token = userTokens[uid];

//     if (!token) {
//       return res.status(404).send("No token found for this user");
//     }

//     const message = {
//       token,
//       notification: {
//         title,
//         body,
//       },
//       data: {
//         uid: uid, // 🔥 PROOF
//         timestamp: new Date().toISOString(),
//       },
//       android: {
//         priority: "high",
//         notification: {
//           channel_id: "default",
//         },
//       },
//     };

//     const response = await admin.messaging().send(message);

//     console.log("📤 SENT TO USER:");
//     console.log({ uid, token, response });

//     res.send({ success: true, response });

//   } catch (err) {
//     console.error("❌ SEND ERROR:", err);
//     res.status(500).send(err.message);
//   }
// });
// app.post("/send-to-user", async (req, res) => {
//   try {
//     const { uid, title, body } = req.body;
//     const token = userTokens[uid];

//     if (!token) {
//       return res.status(404).send("No token found for this user");
//     }

//     const response = await admin.messaging().send(message);

//     // ✅ Is this line present?
//     console.log("📤 SENT TO USER:", { uid, token, response });

//     res.send({ success: true, response });

//   } catch (err) {
//     // ✅ Is this line present?
//     console.error("❌ SEND ERROR:", err.message);
//     res.status(500).send(err.message);
//   }
// });
// app.post("/send-to-user", async (req, res) => {
//   try {
//     const { uid, title, body } = req.body;

//     const token = userTokens[uid];

//     if (!token) {
//       return res.status(404).send("No token found for this user");
//     }

//     // ✅ ADD THIS BLOCK (MISSING PART)
//     const message = {
//       token,
//       notification: {
//         title: title || "Default Title",
//         body: body || "Default Body",
//       },
//       data: {
//         uid: uid,
//         timestamp: new Date().toISOString(),
//       },
//     };

//     const response = await admin.messaging().send(message);

//     console.log("📤 SENT TO USER:", { uid, token, response });

//     res.send({ success: true, response });

//   } catch (err) {
//     console.error("❌ SEND ERROR:", err.message);
//     res.status(500).send(err.message);
//   }
// });
// app.post("/send-to-user", async (req, res) => {
//   try {
//     const { uid, title, body } = req.body;

//     console.log("👉 Incoming UID:", uid);
//     console.log("👉 Stored Tokens:", userTokens);

//     const token = userTokens[uid];

//     if (!token) {
//       console.log("❌ No token for this UID");
//       return res.status(404).send("No token found for this user");
//     }

//     const message = {
//       token,
//       notification: {
//         title: title || "Hello",
//         body: body || "Test notification",
//       },
//     };

//     const response = await admin.messaging().send(message);

//     console.log("📤 SENT:", response);

//     res.send({ success: true, response });

//   } catch (err) {
//     console.error("❌ SEND ERROR:", err.message);
//     res.status(500).send(err.message);
//   }
// });
app.post("/send-to-user", async (req, res) => {
  try {
    const { uid, title, body } = req.body;

    const tokens = userTokens[uid];

    if (!tokens || tokens.length === 0) {
      return res.status(404).send("No tokens found for this user");
    }

    const message = {
      tokens: tokens, // ✅ MULTIPLE TOKENS
      notification: {
        title: title || "Hello",
        body: body || "Multi-device notification 🚀",
      },
    };

    const response = await admin.messaging().sendEachForMulticast(message);

// 🔥 REMOVE INVALID TOKENS
response.responses.forEach((resp, idx) => {
  if (!resp.success) {
    const badToken = tokens[idx];

    console.log("❌ Removing invalid token:", badToken);

    userTokens[uid] = userTokens[uid].filter(t => t !== badToken);
  }
});

console.log("📤 CLEAN TOKENS:", userTokens[uid]);
    console.log("📤 SENT TO ALL DEVICES:", { uid, tokens, response });

    res.send({ success: true, response });

  } catch (err) {
    console.error("❌ SEND ERROR:", err.message);
    res.status(500).send(err.message);
  }
});
// =====================================================
// ✅ 3. DIRECT SEND (OPTIONAL TEST API)
// =====================================================
app.post("/send", async (req, res) => {
  try {
    const { token, title, body } = req.body;

    const message = {
      token,
      notification: {
        title,
        body,
      },
      data: {
        test: "direct-send",
      },
    };

    const response = await admin.messaging().send(message);

    console.log("📤 DIRECT SEND:");
    console.log(response);

    res.send({ success: true, response });

  } catch (err) {
    console.error("❌ DIRECT SEND ERROR:", err);
    res.status(500).send(err.message);
  }
});
app.post("/send-to-all-users", async (req, res) => {
  try {
    const { title, body } = req.body;

    // 🔥 Collect ALL tokens from ALL users
    const allTokens = Object.values(userTokens).flat();

    if (!allTokens || allTokens.length === 0) {
      return res.status(404).send("No tokens available");
    }

    const message = {
      tokens: allTokens,
      notification: {
        title: title || "Global Notification",
        body: body || "Hello to all users 🚀",
      },
    };

    const response = await admin.messaging().sendEachForMulticast(message);

    console.log("📤 BROADCAST TO ALL USERS:", {
      totalUsers: Object.keys(userTokens).length,
      totalTokens: allTokens.length,
      response
    });

    res.send({ success: true, response });

  } catch (err) {
    console.error("❌ BROADCAST ERROR:", err.message);
    res.status(500).send(err.message);
  }
});
// =====================================================
// 🚀 START SERVER
// =====================================================
app.listen(3000, () => {
  console.log("🚀 Server running on port 3000");
});