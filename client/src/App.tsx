import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { PollProvider } from './context/PollContext';
import Landing from './components/Landing';
import TeacherView from './components/Teacher/TeacherView';
import StudentView from './components/Student/StudentView';

function App() {
  return (
    <PollProvider>
      <BrowserRouter>
        <Toaster position="top-right" />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/teacher" element={<TeacherView />} />
          <Route path="/student" element={<StudentView />} />
        </Routes>
      </BrowserRouter>
    </PollProvider>
  );
}

export default App;