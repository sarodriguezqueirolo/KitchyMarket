import { useState } from 'react';

const useNumpad = () => {
    const [numpad, setNumpad] = useState({
        isOpen: false,
        field: null,
        label: '',
        value: 0
    });

    const abrirNumpad = (field, label, value) => {
        setNumpad({ isOpen: true, field, label, value });
    };

    const cerrarNumpad = () => {
        setNumpad(prev => ({ ...prev, isOpen: false }));
    };

    return {
        numpad,
        abrirNumpad,
        cerrarNumpad
    };
};

export default useNumpad;
