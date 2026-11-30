import { useState } from "react";
import { FaPaperPlane, FaSearch, FaUserCircle, FaCircle } from "react-icons/fa";

const Chat = () => {
  const [activeChat, setActiveChat] = useState(1);
  const contacts = [
    { id: 1, name: "Arpita", msg: "Where is my order?", time: "2m ago", unread: 2 },
    { id: 2, name: "Shubham", msg: "Thank you!", time: "1h ago", unread: 0 },
    { id: 3, name: "Harshit", msg: "Issue with payment", time: "1d ago", unread: 0 },
  ];

  return (
    <div className="h-[calc(100vh-120px)] bg-white rounded-lg shadow-sm border border-gray-200 flex overflow-hidden m-6">
      {/* Left: Contacts List */}
      <div className="w-1/3 border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200 bg-gray-50">
            <div className="relative">
                <input placeholder="Search contacts..." className="w-full bg-white border border-gray-200 rounded-lg py-2 pl-9 outline-none text-sm focus:border-[#7367F0]"/>
                <FaSearch className="absolute left-3 top-3 text-gray-400 text-xs"/>
            </div>
        </div>
        <div className="flex-1 overflow-y-auto">
            {contacts.map(c => (
                <div key={c.id} onClick={() => setActiveChat(c.id)} className={`p-4 flex gap-3 cursor-pointer hover:bg-gray-50 border-b border-gray-100 transition ${activeChat === c.id ? 'bg-indigo-50 border-l-4 border-l-[#7367F0]' : ''}`}>
                    <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center text-gray-500 overflow-hidden"><FaUserCircle size={32}/></div>
                    <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-baseline">
                            <h4 className="font-bold text-sm text-gray-800">{c.name}</h4>
                            <span className="text-[10px] text-gray-400">{c.time}</span>
                        </div>
                        <p className={`text-xs mt-1 truncate ${c.unread ? 'font-bold text-gray-800' : 'text-gray-500'}`}>{c.msg}</p>
                    </div>
                    {c.unread > 0 && <div className="w-5 h-5 bg-[#7367F0] text-white text-[10px] flex items-center justify-center rounded-full font-bold">{c.unread}</div>}
                </div>
            ))}
        </div>
      </div>

      {/* Right: Message Window */}
      <div className="flex-1 flex flex-col bg-[#f8f9fa]">
        <div className="p-4 border-b border-gray-200 bg-white flex justify-between items-center">
            <div className="flex items-center gap-3">
                <FaUserCircle className="text-3xl text-gray-300"/>
                <div>
                    <h3 className="font-bold text-gray-700 leading-tight">{contacts.find(c => c.id === activeChat)?.name}</h3>
                    <span className="text-xs text-green-500 font-bold flex items-center gap-1"><FaCircle size={6}/> Online</span>
                </div>
            </div>
        </div>
        <div className="flex-1 p-6 overflow-y-auto space-y-4">
            <div className="flex justify-start">
                <div className="bg-white border border-gray-200 p-3 rounded-tr-xl rounded-br-xl rounded-bl-xl max-w-xs text-sm text-gray-600 shadow-sm">Hello, I need help with my order #24.</div>
            </div>
            <div className="flex justify-end">
                <div className="bg-[#7367F0] text-white p-3 rounded-tl-xl rounded-br-xl rounded-bl-xl max-w-xs text-sm shadow-md">Hi! I'm checking that for you right now.</div>
            </div>
        </div>
        <div className="p-4 bg-white border-t border-gray-200 flex gap-3">
            <input className="flex-1 border border-gray-300 rounded-lg px-4 outline-none focus:border-[#7367F0] focus:ring-1 focus:ring-[#7367F0]" placeholder="Type your message..."/>
            <button className="bg-[#7367F0] text-white p-3 rounded-lg hover:bg-[#685dd8] transition"><FaPaperPlane/></button>
        </div>
      </div>
    </div>
  );
};
export default Chat;