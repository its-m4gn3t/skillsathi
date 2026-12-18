import React from 'react';
import { motion as Motion } from 'framer-motion';
import AdminPanel from '@/components/Dashboard/AdminPanel';

const AdminDashboard = () => {
    return (
        <Motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
        >
            <AdminPanel />
        </Motion.div>
    );
};

export default AdminDashboard;