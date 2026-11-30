import GenericPage from './GenericPage';

export const DeliveryBoys = () => <GenericPage title="Delivery Boys"       columns={["ID","Name","Phone","Status"]} />;
export const Customers    = () => <GenericPage title="Customers"           columns={["ID","Name","Email","Total Orders","Status"]} />;
export const Offers       = () => <GenericPage title="Offers & Coupons"    columns={["ID","Title","Discount","Expiry","Status"]} />;
export const Media        = () => <GenericPage title="Media Library"       columns={["ID","File Name","Size","Uploaded","Status"]} />;
export const Blogs        = () => <GenericPage title="Manage Blogs"        columns={["ID","Title","Author","Views","Status"]} />;
export const Sliders      = () => <GenericPage title="Home Sliders"        columns={["ID","Position","Link","Clicks","Status"]} />;
export const Stock        = () => <GenericPage title="Manage Stock"        columns={["ID","Product","Warehouse","Quantity","Status"]} />;
export const Location     = () => <GenericPage title="Locations"           columns={["ID","City","Pincode","Delivery Fee","Status"]} />;
export const Support      = () => <GenericPage title="Support Tickets"     columns={["ID","Subject","User","Priority","Status"]} />;
export const PromoCodes   = () => <GenericPage title="Promo Codes"         columns={["ID","Code","Value","Usage","Status"]} />;
export const Featured     = () => <GenericPage title="Featured Sections"   columns={["ID","Title","Type","Items","Status"]} />;