import React from 'react';

const WhatsAppWidget = () => {
  return (
    <a 
      href="https://wa.me/tu-numero-aqui" 
      className="whatsapp-float"
      target="_blank"
      rel="noopener noreferrer"
    >
      <i className="fab fa-whatsapp"></i>
    </a>
  );
};

export default WhatsAppWidget;