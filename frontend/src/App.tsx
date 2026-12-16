import { BrowserRouter, Routes, Route } from "react-router";
import { SignIn } from "./Pages/SigIn";
import { SignUp } from "./Pages/SignUp";
import { Chat } from "./Pages/Chat";
import { Home } from "./Pages/Home";


function App(){
  return (
    <div>
      <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home/>} />
        <Route path="/signin" element={<SignIn/>} />
        <Route path="/signup" element={<SignUp/>} />
        <Route path="/chat/:id" element={<Chat/>} />
        <Route path="/:projectId" element={<Chat/>} />

      </Routes>
      </BrowserRouter>
    </div>
  )
}

export default App