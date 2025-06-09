import { useState } from 'react';

const ContactWidget = () => {
  const [isOpen, setIsOpen] = useState(false);

  const toggleWidget = () => setIsOpen(!isOpen);

  const contacts = [
    {
      id: 'telegram',
      href: 'https://t.me/+fTyw0RbT2Kk5NTI0', // Replace this
      icon: '/icons/telegram.svg', // Make sure this file exists in /public/icons
      alt: 'Telegram',
    },
    {
      id: 'whatsapp',
      href: 'https://wa.me/6285133774373', // Replace this
      icon: '/icons/whatsapp.svg', // Make sure this file exists in /public/icons
      alt: 'WhatsApp',
    },
  ];

  return (
    <div className="fixed bottom-20 right-6 flex flex-col items-end gap-3 z-50">
      {isOpen &&
        contacts.map((contact, index) => (
          <a
            key={contact.id}
            href={contact.href}
            target="_blank"
            rel="noopener noreferrer"
            className="w-14 h-12 shadow-md rounded-full flex items-center justify-center transition-all hover:scale-110"
            style={{ transitionDelay: `${index * 100}ms` }}
          >
            <img src={contact.icon} alt={contact.alt} className="w-12 h-12" />
          </a>
        ))}

      <button
        onClick={toggleWidget}
        className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all ${
          isOpen
            ? 'bg-black text-white'
            : 'bg-black text-[#e8c670] items-center align-middle justify-center'
        }`}
      >
        {isOpen ? '✕' : <i className="text-xl fi fi-sr-phone-call"></i>}
      </button>
    </div>
  );
};

export default ContactWidget;
