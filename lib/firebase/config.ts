import { initializeApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = { 
  apiKey : "AIzaSyBhFDoYgy4AX6e00qf1uSBD2qxffreDBDw" , 
  authDomain : "baogiaxaydunghoangtin-67def.firebaseapp.com" , 
  projectId : "baogiaxaydunghoangtin-67def" , 
  messagingSenderId : "795557779035" , 
  appId : "1:795557779035:web:7002d5787088a56a85d17e" 
};
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const db = getFirestore(app);
const auth = getAuth(app);

export { app, db, auth };