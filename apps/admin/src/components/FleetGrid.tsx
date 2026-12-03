import React from 'react';
import { Plus, Car } from 'lucide-react';
import { FleetVehicle, VehicleStatus } from '@cyphrdrive/contracts';

interface GridProps {
  vehicles: FleetVehicle[];
  onSelectVehicle: (vehicle: FleetVehicle) => void;
  onBookVehicle?: (vehicle: FleetVehicle) => void;
  onAssignSlotClick?: (slotNumber: string) => void;
}

export const FleetGrid: React.FC<GridProps> = ({ 
  vehicles, 
  onSelectVehicle, 
  onBookVehicle,
  onAssignSlotClick 
}) => {
  const getBadgeClass = (status: VehicleStatus) => {
    switch (status) {
      case 'available': return 'bg-teal-500 text-white';
      case 'picked-up': return 'bg-indigo-400 text-white';
      case 'booked': return 'bg-orange-400 text-white';
      case 'service': return 'bg-amber-400 text-white';
      case 'issue': return 'bg-rose-500 text-white';
    }
  };

  // If 0 vehicles are present, render 8 interactive empty parking bay cards
  if (vehicles.length === 0) {
    const emptySlots = ['001', '002', '003', '004', '005', '006', '007', '008'];

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {emptySlots.map((slot) => (
          <div
            key={slot}
            onClick={() => onAssignSlotClick?.(slot)}
            className="group border-2 border-dashed border-slate-200 hover:border-blue-500 hover:bg-blue-50/20 rounded-2xl p-5 flex flex-col justify-between h-56 transition-all cursor-pointer bg-white"
          >
            <div className="flex justify-between items-center">
              <span className="font-mono text-xs font-bold text-slate-400 group-hover:text-blue-600 transition">
                Bay {slot}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-400">
                Unassigned
              </span>
            </div>

            <div className="flex flex-col items-center justify-center space-y-2 py-2">
              <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200/60 group-hover:bg-blue-100/50 group-hover:border-blue-200 flex items-center justify-center text-slate-400 group-hover:text-blue-600 transition">
                <Car className="w-6 h-6 stroke-[1.5]" />
              </div>
              <span className="text-xs font-bold text-slate-600 group-hover:text-blue-700 transition">
                + Assign Vehicle
              </span>
            </div>

            <div className="pt-2 border-t border-slate-100 text-[10px] text-slate-400 flex justify-between items-center">
              <span>Ready for onboarding</span>
              <span className="font-bold text-blue-600 opacity-0 group-hover:opacity-100 transition">Slot {slot} &gt;</span>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Normal Grid with Vehicles
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
      {vehicles.map((v, index) => {
        const slotNumber = String(index + 1).padStart(3, '0');
        const isAvailable = v.status === 'available';

        return (
          <div
            key={v.id}
            onClick={() => onSelectVehicle(v)}
            className="group bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between h-56 shadow-sm hover:shadow-md transition cursor-pointer relative overflow-hidden"
          >
            {/* Status Pill */}
            <div className="flex justify-end z-10">
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${getBadgeClass(v.status)}`}>
                {v.status}
              </span>
            </div>

            {/* Vehicle Image or Slot Number */}
            <div className="flex-1 flex items-center justify-center">
              {v.image ? (
                <img src={v.image} alt={v.model} className="max-h-24 object-contain" />
              ) : (
                <span className="text-4xl font-extrabold text-slate-200 font-mono tracking-wider">
                  {slotNumber}
                </span>
              )}
            </div>

            {/* Hover "Book" Overlay */}
            {isAvailable && (
              <div 
                onClick={(e) => {
                  e.stopPropagation();
                  onBookVehicle?.(v);
                }}
                className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-20 backdrop-blur-[1px]"
              >
                <button className="px-5 py-2 bg-white text-slate-900 hover:bg-slate-100 font-black text-sm rounded-xl shadow-xl transition transform scale-95 group-hover:scale-100">
                  Book
                </button>
              </div>
            )}

            {/* Vehicle Info */}
            <div className="pt-2 border-t border-slate-100 flex justify-between items-baseline z-10">
              <div>
                <p className="text-xs font-bold text-slate-800">{v.brand} {v.model}</p>
                <p className="text-xs font-black text-slate-900 mt-0.5">{v.ratePerDay}<span className="text-[10px] text-slate-400 font-normal">/day</span></p>
              </div>
              <span className="text-[10px] font-mono text-slate-400">{v.ref}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};