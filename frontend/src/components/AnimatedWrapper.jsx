import { motion } from 'framer-motion';

const containerVariants = {
    hidden: { opacity: 0 },
    show: {
        opacity: 1,
        transition: {
            staggerChildren: 0.06
        }
    }
};

const itemVariants = {
    hidden: { opacity: 0, y: -12 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
};

export const AnimatedList = ({ children, className = "" }) => {
    return (
        <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className={className}
        >
            {children}
        </motion.div>
    );
};

export const AnimatedCard = ({ children, className = "" }) => {
    return (
        <motion.div
            variants={itemVariants}
            className={className}
        >
            {children}
        </motion.div>
    );
};

export const AnimatedTableBody = ({ children, className = "" }) => {
    return (
        <motion.tbody
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className={className}
        >
            {children}
        </motion.tbody>
    );
};

export const AnimatedTableRow = ({ children, className = "", ...props }) => {
    return (
        <motion.tr
            variants={itemVariants}
            className={className}
            {...props}
        >
            {children}
        </motion.tr>
    );
};
