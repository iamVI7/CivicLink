import React from 'react';

const F = "'DM Sans', sans-serif";

const TypingIndicator = ({ users }) => {
  if (users.length === 0) return null;

  let text = '';
  if (users.length === 1) {
    text = `${users[0]} is typing...`;
  } else if (users.length === 2) {
    text = `${users[0]} and ${users[1]} are typing...`;
  } else {
    text = `${users.length} people are typing...`;
  }

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      fontSize: 11,
      color: '#9ca3af',
      fontFamily: F
    }}>
      <div style={{ display: 'flex', gap: 2 }}>
        <span style={{
          width: 3,
          height: 3,
          borderRadius: '50%',
          background: '#9ca3af',
          animation: 'typing 1.4s infinite'
        }} />
        <span style={{
          width: 3,
          height: 3,
          borderRadius: '50%',
          background: '#9ca3af',
          animation: 'typing 1.4s infinite 0.2s'
        }} />
        <span style={{
          width: 3,
          height: 3,
          borderRadius: '50%',
          background: '#9ca3af',
          animation: 'typing 1.4s infinite 0.4s'
        }} />
      </div>
      {text}

      <style>{`
        @keyframes typing {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
          30% { transform: translateY(-4px); opacity: 1; }
        }
      `}</style>
    </div>
  );
};

export default TypingIndicator;