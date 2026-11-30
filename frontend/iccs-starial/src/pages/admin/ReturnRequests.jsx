import { useState } from "react";
import { FaDownload, FaPlus, FaSearch, FaEllipsisV } from "react-icons/fa";

const ReturnRequests = () => {
  const [requests] = useState([
    { id: "#101", orderId: "Sample Item A", reason: "Defective", date: "2026-01-20", status: "Active", refund: "₹1,200" },
    { id: "#102", orderId: "Sample Item B", reason: "Wrong Item", date: "2026-01-21", status: "Pending", refund: "₹450" },
    { id: "#103", orderId: "Sample Item C", reason: "Not needed", date: "2026-01-22", status: "Active", refund: "₹9,500" },
    { id: "#104", orderId: "Sample Item D", reason: "Late Delivery", date: "2026-01-23", status: "Rejected", refund: "₹0" },
  ]);

  return (
    <div className="animate-fade-in p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
            <h1 className="text-2xl font-bold text-[#2f2b3d]">Return Requests</h1>
            <p className="text-xs text-gray-500 mt-1">Manage return requests and view details</p>
        </div>
        <div className="flex gap-2">
            <button className="bg-white border border-gray-300 text-gray-600 px-4 py-2 rounded-lg text-sm flex items-center gap-2 hover:bg-gray-50"><FaDownload/> Export</button>
            <button className="bg-[#7367F0] text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-[#685dd8]"><FaPlus/> Add New</button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex gap-2">
                <button className="px-3 py-1.5 bg-[#f8f7fa] text-gray-600 rounded text-xs font-bold">All</button>
                <button className="px-3 py-1.5 bg-white text-gray-500 rounded text-xs font-bold hover:bg-gray-100">Active</button>
                <button className="px-3 py-1.5 bg-white text-gray-500 rounded text-xs font-bold hover:bg-gray-100">Pending</button>
            </div>
            <div className="relative">
                <input type="text" placeholder="Search..." className="pl-8 pr-4 py-1.5 border border-gray-300 rounded-md text-sm outline-none w-64"/>
                <FaSearch className="absolute left-2.5 top-2.5 text-gray-400 text-xs"/>
            </div>
        </div>

        <table className="w-full text-left">
            <thead className="bg-[#f8f9fa] text-xs text-gray-500 font-bold uppercase">
                <tr>
                    <th className="px-6 py-4">ID</th>
                    <th className="px-6 py-4">Order Item</th>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4">Reason</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Refund Amt</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                </tr>
            </thead>
            <tbody className="text-sm divide-y divide-gray-100">
                {requests.map((row, i) => (
                    <tr key={i} className="hover:bg-[#f8f7fa]">
                        <td className="px-6 py-4 text-blue-500 font-bold">{row.id}</td>
                        <td className="px-6 py-4 font-medium text-[#2f2b3d]">{row.orderId}</td>
                        <td className="px-6 py-4 text-gray-500">{row.date}</td>
                        <td className="px-6 py-4 text-gray-500">{row.reason}</td>
                        <td className="px-6 py-4">
                            <span className={`px-2 py-1 rounded text-[10px] font-bold ${
                                row.status === 'Active' ? 'bg-green-100 text-green-700' :
                                row.status === 'Pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
                            }`}>{row.status}</span>
                        </td>
                        <td className="px-6 py-4 font-bold text-gray-700">{row.refund}</td>
                        <td className="px-6 py-4 text-right text-gray-400 cursor-pointer"><FaEllipsisV /></td>
                    </tr>
                ))}
            </tbody>
        </table>
      </div>
    </div>
  );
};
export default ReturnRequests;