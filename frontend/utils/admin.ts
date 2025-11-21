export const isAdmin = (email: string) => {
    return email === process.env.NEXT_PUBLIC_ADMIN_EMAIL;
  };
  
  export const getAdminRoutes = () => [
    { label: 'Tools', href: '/admin/equipment', component: 'EquipmentList' },
    { label: 'Bookings', href: '/admin/bookings', component: 'BookingsList' },
    { label: 'Analytics', href: '/admin/analytics', component: 'Analytics' },
    { label: 'Users', href: '/admin/users', component: 'UsersList' },
  ];