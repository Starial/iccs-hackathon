import { useState } from "react";
import { FaFileAlt, FaCheckCircle, FaTimesCircle, FaSearch, FaEllipsisV, FaPlus, FaPen, FaEye } from "react-icons/fa";

const Policies = () => {
  const [policies] = useState([
    { id: 1, name: "Privacy Policy", lastUpdated: "2025-10-24", status: "Published", views: "12.5k" },
    { id: 2, name: "Terms & Conditions", lastUpdated: "2025-09-10", status: "Published", views: "8.2k" },
    { id: 3, name: "Return & Refund Policy", lastUpdated: "2026-01-15", status: "Draft", views: "0" },
    { id: 4, name: "Shipping Policy", lastUpdated: "2025-11-05", status: "Published", views: "5.1k" },
    { id: 5, name: "Seller Guidelines", lastUpdated: "2025-12-01", status: "Archived", views: "1.2k" },
  ]);

  return (
    <div className="animate-fade-in p-6">
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#2f2b3d]">Manage Policies</h1>
          <p className="text-xs text-gray-500 mt-1">Create and edit website legal content.</p>
        </div>
        <button className="bg-[#7367F0] text-white px-5 py-2.5 rounded-lg font-bold shadow-lg shadow-indigo-500/30 flex items-center gap-2 hover:bg-[#685dd8] transition transform active:scale-95">
          <FaPlus /> Add New Policy
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-center gap-4">
          <h2 className="font-bold text-gray-700">All Policies</h2>
          <div className="relative w-full sm:w-72">
            <input type="text" placeholder="Search policies..." className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#7367F0]/20 outline-none transition-all"/>
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#f8f9fa] text-xs font-bold text-gray-500 uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4 border-b">Policy Name</th>
                <th className="px-6 py-4 border-b">Last Updated</th>
                <th className="px-6 py-4 border-b">Views</th>
                <th className="px-6 py-4 border-b text-center">Status</th>
                <th className="px-6 py-4 border-b text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {policies.map((policy) => (
                <tr key={policy.id} className="hover:bg-[#f8f7fa] transition duration-150">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-[#7367F0]/10 text-[#7367F0] rounded-lg"><FaFileAlt /></div>
                      <span className="font-semibold text-[#2f2b3d]">{policy.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-500">{policy.lastUpdated}</td>
                  <td className="px-6 py-4 text-gray-500 font-medium">{policy.views}</td>
                  <td className="px-6 py-4 text-center">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                      policy.status === 'Published' ? 'bg-green-100 text-green-700' : 
                      policy.status === 'Draft' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-500'
                    }`}>{policy.status}</span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                        <button className="p-2 text-gray-400 hover:text-[#7367F0] hover:bg-gray-100 rounded transition" title="View"><FaEye /></button>
                        <button className="p-2 text-gray-400 hover:text-green-600 hover:bg-gray-100 rounded transition" title="Edit"><FaPen size={12} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
export default Policies;