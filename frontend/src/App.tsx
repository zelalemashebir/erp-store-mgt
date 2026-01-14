import React from 'react';
import RequisitionForm from './components/RequisitionForm';
import RequisitionList from './components/RequisitionList';
import { Routes, Route, Link } from 'react-router-dom';

function App() {
  return (
    <div className="App">
      <header style={{ textAlign: 'center', padding: '20px' }}>
        <h1>ERP Store Management</h1>
        <nav style={{ marginTop: 8 }}>
          <Link to="/form" style={{ marginRight: 12 }}>New Requisition</Link>
          <Link to="/requisitions">Requested Data</Link>
        </nav>
      </header>

      <main>
        <Routes>
          <Route path="/" element={<RequisitionForm />} />
          <Route path="/form" element={<RequisitionForm />} />
          <Route path="/requisitions" element={<RequisitionList />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
