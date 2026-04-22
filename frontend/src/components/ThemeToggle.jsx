import { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';

export function useDarkMode() {
    const [isDark, setIsDark] = useState(() => {
        if (typeof globalThis.window !== 'undefined') {
            return document.documentElement.classList.contains('dark');
        }
        return false;
    });

    useEffect(() => {
        const observer = new MutationObserver(() => {
            setIsDark(document.documentElement.classList.contains('dark'));
        });
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        return () => observer.disconnect();
    }, []);

    return isDark;
}

function ThemeToggle() {
    const isDark = useDarkMode();

    const toggleTheme = () => {
        const newTheme = !isDark;

        if (newTheme) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
        }
    };

    return (
        <button
            onClick={toggleTheme}
            className="p-2 rounded-xl text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 transition-colors"
            aria-label="Alternar modo oscuro"
            title="Alternar modo oscuro"
        >
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
        </button>
    );
}

export default ThemeToggle;
