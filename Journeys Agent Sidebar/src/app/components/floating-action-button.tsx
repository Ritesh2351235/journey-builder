import { useState, useRef, useEffect } from 'react';
import { Plus, CheckSquare, ThumbsUp, Bell, Radio, MoreHorizontal } from 'lucide-react';

interface FloatingActionButtonProps {
  onMenuItemClick: (item: string) => void;
}

export function FloatingActionButton({ onMenuItemClick }: FloatingActionButtonProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    }

    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen]);

  const menuItems = [
    { id: 'tasks', label: 'Tasks and Sub-Tickets', icon: CheckSquare },
    { id: 'approvals', label: 'Approvals', icon: ThumbsUp },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'broadcast', label: 'Broadcast', icon: Radio },
    { id: 'other', label: 'Other card type', icon: MoreHorizontal },
  ];

  const handleItemClick = (itemId: string) => {
    onMenuItemClick(itemId);
    setIsMenuOpen(false);
  };

  return (
    <div ref={menuRef} className="absolute bottom-4 right-4 z-[9999]">
      {/* Menu */}
      {isMenuOpen && (
        <div className="absolute bottom-16 right-0 w-56 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden mb-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => handleItemClick(item.id)}
                className="w-full px-4 py-3 text-left hover:bg-blue-50 transition-colors flex items-center gap-3 border-b border-gray-100 last:border-b-0"
              >
                <Icon className="w-5 h-5 text-gray-600" />
                <span className="text-sm font-medium text-gray-700">{item.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* FAB Button */}
      <button
        onClick={() => setIsMenuOpen(!isMenuOpen)}
        className={`w-14 h-14 rounded-full shadow-lg transition-all duration-200 flex items-center justify-center ${
          isMenuOpen
            ? 'bg-gray-600 hover:bg-gray-700 rotate-45'
            : 'bg-blue-600 hover:bg-blue-700'
        }`}
        aria-label="Add custom event"
      >
        <Plus className="w-6 h-6 text-white" />
      </button>

      {/* Label */}
      {!isMenuOpen && (
        <div className="absolute bottom-16 right-0 bg-gray-900 text-white text-xs px-3 py-1.5 rounded-md whitespace-nowrap pointer-events-none opacity-0 hover:opacity-100 transition-opacity">
          Add custom event
        </div>
      )}
    </div>
  );
}