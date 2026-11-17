import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Login from './pages/Login.jsx'
import Profile from './pages/Profile.jsx'
      import Register from "./pages/Register.jsx";
import Home from './pages/Home.jsx'
import {BrowserRouter,Routes,Route} from 'react-router-dom'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
    <Routes>
      <Route path="/" element={<Home/>}/>
      <Route path="/profile" element={<Profile/>}/>
      <Route path="/login" element={<Login/>}/> 
<Route path="/register" element={<Register />} />
    </Routes>
    </BrowserRouter>
  </StrictMode>
)
