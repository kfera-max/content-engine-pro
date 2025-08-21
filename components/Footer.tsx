import React from 'react';

const Footer: React.FC = () => {
  return (
    <footer className="mt-16 border-t border-gray-700/60 bg-brand.bg/40">
      <div className="max-w-6xl mx-auto px-4 py-12 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-8 text-sm">
        <div>
          <h4 className="text-gray-200 font-semibold mb-3">Brand</h4>
          <ul className="space-y-2 text-brand-text-secondary">
            <li><a className="hover:text-white" href="#">About</a></li>
            <li><a className="hover:text-white" href="#">Blog</a></li>
            <li><a className="hover:text-white" href="#">Careers</a></li>
          </ul>
        </div>
        <div>
          <h4 className="text-gray-200 font-semibold mb-3">Product</h4>
          <ul className="space-y-2 text-brand-text-secondary">
            <li><a className="hover:text-white" href="#">Features</a></li>
            <li><a className="hover:text-white" href="#">Pricing</a></li>
            <li><a className="hover:text-white" href="#">Changelog</a></li>
          </ul>
        </div>
        <div>
          <h4 className="text-gray-200 font-semibold mb-3">Resources</h4>
          <ul className="space-y-2 text-brand-text-secondary">
            <li><a className="hover:text-white" href="#">Docs</a></li>
            <li><a className="hover:text-white" href="#">Support</a></li>
            <li><a className="hover:text-white" href="#">API</a></li>
          </ul>
        </div>
        <div>
          <h4 className="text-gray-200 font-semibold mb-3">Legal</h4>
          <ul className="space-y-2 text-brand-text-secondary">
            <li><a className="hover:text-white" href="#">Terms</a></li>
            <li><a className="hover:text-white" href="#">Privacy</a></li>
            <li><a className="hover:text-white" href="#">Security</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-gray-700/60 py-6 text-center text-xs text-gray-400">
        © {new Date().getFullYear()} AI Suite Pro. All rights reserved.
      </div>
    </footer>
  );
};

export default Footer;


