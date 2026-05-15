import { AnimatePresence, motion } from 'framer-motion';
import PropTypes from 'prop-types';

const containerVariants = {
    hidden: { opacity: 0, x: -50 },
    show: {
        opacity: 1,
        x: 0,
        transition: {
            staggerChildren: 0.08,
            type: "spring",
            stiffness: 300,
            damping: 24
        }
    }
};

const itemVariants = {
    hidden: { opacity: 0, x: -30 },
    show: { opacity: 1, x: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
};

export const AnimatedList = ({ children, className = "", keyProp, ...props }) => {
    return (
        <AnimatePresence mode="popLayout">
            <motion.div
                layout
                key={keyProp}
                variants={containerVariants}
                initial="hidden"
                animate="show"
                className={className}
                {...props}
            >
                {children}
            </motion.div>
        </AnimatePresence>
    );
};

export const AnimatedCard = ({ children, className = "", ...props }) => {
    return (
        <motion.div
            layout
            variants={itemVariants}
            className={className}
            {...props}
        >
            {children}
        </motion.div>
    );
};

export const AnimatedTableBody = ({ children, className = "" }) => {
    return (
        <motion.tbody
            layout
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
            layout
            variants={itemVariants}
            initial="hidden"
            animate="show"
            className={className}
            {...props}
        >
            {children}
        </motion.tr>
    );
};

const hoverGrowVariants = {
    idle: { scale: 1 },
    hover: { scale: 1.2, transition: { duration: 0.25, delay: 0.25, ease: "easeInOut" } }
};

const hoverRowVariants = {
    idle: { scale: 1 },
    hover: { scale: 1 }
};

export const AnimatedHoverWrapper = ({ children, className = "" }) => {
    return (
        <motion.div
            variants={hoverGrowVariants}
            initial="idle"
            whileHover="hover"
            className={className}
        >
            {children}
        </motion.div>
    );
};

export const AnimatedHoverRow = ({ children, className = "", ...props }) => {
    return (
        <motion.tr
            variants={hoverRowVariants}
            initial="idle"
            whileHover="hover"
            className={className}
            {...props}
        >
            {children}
        </motion.tr>
    );
};

AnimatedList.propTypes = {
    children: PropTypes.node,
    className: PropTypes.string,
    keyProp: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
};

AnimatedCard.propTypes = {
    children: PropTypes.node,
    className: PropTypes.string
};

AnimatedTableBody.propTypes = {
    children: PropTypes.node,
    className: PropTypes.string
};

AnimatedTableRow.propTypes = {
    children: PropTypes.node,
    className: PropTypes.string
};

AnimatedHoverWrapper.propTypes = {
    children: PropTypes.node,
    className: PropTypes.string
};

AnimatedHoverRow.propTypes = {
    children: PropTypes.node,
    className: PropTypes.string
};
