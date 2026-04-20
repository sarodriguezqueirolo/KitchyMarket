import { useState } from 'react';

const today = new Date().toISOString().split('T')[0];

const useOrdenesFilters = () => {
    const [filterStatus, setFilterStatus] = useState('');
    const [filterDates, setFilterDates] = useState({
        inicio: today,
        fin: today
    });

    const handleDateChange = (campo, valor) => {
        setFilterDates(prev => ({ ...prev, [campo]: valor }));
    };

    const resetFiltros = () => {
        setFilterStatus('');
        setFilterDates({ inicio: today, fin: today });
    };

    return {
        today,
        filterStatus,
        setFilterStatus,
        filterDates,
        handleDateChange,
        resetFiltros
    };
};

export default useOrdenesFilters;
