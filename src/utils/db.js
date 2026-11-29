
import mongoose from "mongoose";

let isConnected = false;

export const connectToDB = async () => {    

    if(isConnected) {
        return;
    } 

    try {
        const db = await mongoose.connect(process.env.DB_CONNECTION_STRING, {
            dbName: 'prompthub',
        });
        console.log('MongoDB connected', db.connection.name);    
        isConnected = true;
    } catch (error) {
        console.error('Error connecting to MongoDB', error);
    }
}