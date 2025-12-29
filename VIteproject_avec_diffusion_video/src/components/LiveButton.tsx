import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

interface LiveButtonProps {
  className?: string;
  drawId: string;
}

const LiveButton: React.FC<LiveButtonProps> = ({ className = '', drawId }) => {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate(`/live-draw/${drawId}`);
  };

  return (
    <motion.button
      onClick={handleClick}
      className={`flex items-center bg-gradient-to-r from-red-600 to-red-500 text-white font-bold py-1 px-3 rounded-full shadow-lg ${className}`}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      animate={{
        boxShadow: ['0px 0px 0px 0px rgba(255, 0, 0, 0.3)', '0px 0px 15px 2px rgba(255, 0, 0, 0.5)'],
      }}
      transition={{
        boxShadow: {
          repeat: Infinity,
          repeatType: 'reverse',
          duration: 1,
        },
      }}
    >
      <motion.div
        className="w-2 h-2 bg-white rounded-full mr-2"
        animate={{ opacity: [1, 0.5, 1] }}
        transition={{ duration: 1.5, repeat: Infinity }}
      />
      LIVE
    </motion.button>
  );
};

export default LiveButton;