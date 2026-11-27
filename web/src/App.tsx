import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import OrganizationList from './pages/OrganizationList';
import OrganizationCreate from './pages/OrganizationCreate';
import OrganizationEdit from './pages/OrganizationEdit';
import CategoryList from './pages/CategoryList';
import CategoryCreate from './pages/CategoryCreate';
import CategoryEdit from './pages/CategoryEdit';
import ProductList from './pages/ProductList';
import ProductCreate from './pages/ProductCreate';
import ProductEdit from './pages/ProductEdit';
import InventoryList from './pages/InventoryList';
import InventoryAdd from './pages/InventoryAdd';
import InventoryReduce from './pages/InventoryReduce';
import InventoryHistory from './pages/InventoryHistory';
import POS from './pages/POS';
import TransactionHistory from './pages/TransactionHistory';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/organizations" element={<OrganizationList />} />
        <Route path="/organizations/create" element={<OrganizationCreate />} />
        <Route path="/organizations/:id/edit" element={<OrganizationEdit />} />
        <Route path="/categories" element={<CategoryList />} />
        <Route path="/categories/create" element={<CategoryCreate />} />
        <Route path="/categories/:id/edit" element={<CategoryEdit />} />
        <Route path="/products" element={<ProductList />} />
        <Route path="/products/create" element={<ProductCreate />} />
        <Route path="/products/:id/edit" element={<ProductEdit />} />
        <Route path="/inventory" element={<InventoryList />} />
        <Route path="/inventory/:id/add" element={<InventoryAdd />} />
        <Route path="/inventory/:id/reduce" element={<InventoryReduce />} />
        <Route path="/inventory/:id/history" element={<InventoryHistory />} />
        <Route path="/pos" element={<POS />} />
        <Route path="/transactions" element={<TransactionHistory />} />
      </Routes>
    </Router>
  );
}

export default App;
