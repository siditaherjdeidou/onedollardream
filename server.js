// Minimal backend to sync live totals via Stripe webhook
// 1) Receives Stripe events at POST /webhooks/stripe
// 2) Increments a counter for $1 successful payments (Payment Link or amount filter)
// 3) Serves GET /api/totals -> { count }
//
// Usage:
//   npm init -y && npm i express cors stripe dotenv
//   node server.js
//
// Env vars (.env):
//   STRIPE_WEBHOOK_SECRET=whsec_xxx
//   PORT=3000
//
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import Stripe from 'stripe';
import fs from 'fs';

dotenv.config();
const app = express();
const PORT = process.env.PORT || 3000;
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', { apiVersion: '2023-10-16' }); // optional (not required for webhook verification)
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

const DB_FILE = './db.json';
function loadDB(){
  try{ return JSON.parse(fs.readFileSync(DB_FILE,'utf8')); } catch{ return { count:0, processed: {} }; }
}
function saveDB(db){
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}
let db = loadDB();

app.use(cors());
app.get('/api/totals', (req,res)=>{
  res.json({ count: db.count });
});

// Stripe requires raw body for signature verification
app.post('/webhooks/stripe', express.raw({type: 'application/json'}), (req,res)=>{
  let event;
  try{
    const sig = req.headers['stripe-signature'];
    if(!sig || !webhookSecret){ return res.status(400).send('Missing signature or secret'); }
    event = Stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  }catch (err){
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Idempotency: do not process the same event twice
  if(db.processed[event.id]){
    return res.json({ received: true, duplicate: true });
  }

  // Count logic: count $1 successful payments
  // You can refine this to check for a specific Payment Link ID or Product ID
  if(event.type === 'checkout.session.completed' || event.type === 'payment_intent.succeeded'){
    try{
      const obj = event.data.object;
      // amount_total is in cents for checkout.session
      const amountCents = obj.amount_total || obj.amount || (obj.amount_received ?? 0);
      if (typeof amountCents === 'number' && amountCents === 100){
        db.count += 1;
      }else{
        // Optional: if you use a specific payment_link id, prefer that:
        // if (obj.payment_link === 'plink_123'){ db.count += 1; }
      }
      db.processed[event.id] = true;
      saveDB(db);
    }catch(e){
      console.error('Error counting payment:', e);
    }
  }

  res.json({ received: true });
});

app.listen(PORT, ()=>{
  console.log(`API running on http://localhost:${PORT}`);
  console.log('GET  /api/totals');
  console.log('POST /webhooks/stripe');
});
