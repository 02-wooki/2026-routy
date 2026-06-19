import { Outlet } from 'react-router-dom';
import Navigation from './Navigation';

const Layout = () => {
  return (
    <div className="min-h-screen bg-white flex">
      {/* Navigation - handles mobile and desktop logic internally */}
      <Navigation />

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-20 xl:pl-64 transition-all">
        <div className="mx-auto w-full max-w-[1400px] min-h-screen relative">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default Layout;
