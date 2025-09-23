Before starting the project set these things 

-------
------
npm i (if getting error then npm install --force)
npm run dev 

-------
-------
1)VITE_APPOINTMENT_GET_URL=http://127.0.0.1:8000/appointments-by-email
                           (Your local host url on which your backend is running) /appointments-by-email

2)VITE_AUTH_API= Your ngrok url

3)VITE_CHAT_API= Same ngrok url

4)VITE_VAPI_PUBLIC_KEY= (Vapi public key)

5)VITE_ASSISTANT_ID=The same assistant id of clinic bot 



How it will work?
 
1) Make an account and check your database got the user collection.
2) Then login on your account you just made 
3) Call button will directly call your ai agent 
4) Chat with ai 
  
 ---------------------------User features--------------------------------

 1) On dashboard he can check the (total messages) , ( total appointments , upcoming , completed ) , (How many appointments booked by call and by chat) , (Total call time user spent on to done the booking)

 2) Chat button you can chat there and also can see your all chat history saved in local storage

 3) Place a call button you can directly call the ai agent and also can see the call history saved in local storage 

 4) Profile button  can see and change your things 

 