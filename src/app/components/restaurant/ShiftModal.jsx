import React, { useState, useEffect } from 'react';
import { X, Play, Square, Terminal as TerminalIcon } from 'lucide-react';
import { posAPI } from '../../../services/api';

export function ShiftModal({ isOpen, onClose }) {
  const [currentShift, setCurrentShift] = useState(null);
  const [terminals, setTerminals] = useState([]);
  const [selectedTerminal, setSelectedTerminal] = useState('');
  const [startingCash, setStartingCash] = useState('');
  const [endingCash, setEndingCash] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [shiftRes, termRes] = await Promise.all([
        posAPI.getCurrentShift(),
        posAPI.getTerminals()
      ]);
      if (shiftRes.success && shiftRes.data) {
        setCurrentShift(shiftRes.data);
      } else {
        setCurrentShift(null);
      }
      
      if (termRes.success) {
        setTerminals(termRes.data);
        if (termRes.data.length > 0) setSelectedTerminal(termRes.data[0].id);
      }
    } catch (err) {
      console.error('Error loading shift data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenShift = async () => {
    try {
      setLoading(true);
      const res = await posAPI.openShift({
        terminal_id: selectedTerminal,
        starting_cash: Number(startingCash) || 0
      });
      if (res.success) {
        setCurrentShift(res.data);
        setStartingCash('');
      }
    } catch (err) {
      alert(err.message || 'Failed to open shift');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseShift = async () => {
    try {
      setLoading(true);
      const res = await posAPI.closeShift({
        ending_cash: Number(endingCash) || 0
      });
      if (res.success) {
        setCurrentShift(null);
        setEndingCash('');
        onClose();
      }
    } catch (err) {
      alert(err.message || 'Failed to close shift');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
      <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-600">
              <TerminalIcon size={20} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Shift Management</h2>
              <p className="text-xs text-gray-500">Manage your POS terminal session</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="flex justify-center py-8"><span className="animate-pulse text-amber-500">Loading...</span></div>
          ) : currentShift ? (
            <div className="space-y-6">
              <div className="bg-amber-50 rounded-xl p-4 border border-amber-100">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-medium text-amber-800">Current Shift Active</span>
                  <span className="px-2.5 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-semibold">Open</span>
                </div>
                <div className="space-y-2 text-sm text-amber-900/80">
                  <div className="flex justify-between">
                    <span>Started:</span>
                    <span className="font-medium">{new Date(currentShift.opened_at).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Starting Cash:</span>
                    <span className="font-medium">${Number(currentShift.starting_cash).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Terminal:</span>
                    <span className="font-medium">{currentShift.Terminal?.name || 'Unknown'}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700">Declare Ending Cash</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-gray-400">LKR</span>
                  <input 
                    type="number" 
                    value={endingCash}
                    onChange={(e) => setEndingCash(e.target.value)}
                    className="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition-all"
                    placeholder="0.00"
                  />
                </div>
              </div>

              <button 
                onClick={handleCloseShift}
                className="w-full flex items-center justify-center gap-2 py-3 bg-gray-900 hover:bg-gray-800 text-white rounded-xl font-medium transition-colors"
              >
                <Square size={16} className="fill-current" /> Close Shift
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 text-center">
                <p className="text-sm text-gray-600">You must open a shift before processing orders or taking payments.</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Select Terminal</label>
                  <select 
                    value={selectedTerminal}
                    onChange={(e) => setSelectedTerminal(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition-all"
                  >
                    {terminals.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                    {terminals.length === 0 && <option value="">No terminals found</option>}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Starting Cash (Float)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-gray-400">LKR</span>
                    <input 
                      type="number" 
                      value={startingCash}
                      onChange={(e) => setStartingCash(e.target.value)}
                      className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition-all"
                      placeholder="0.00"
                    />
                  </div>
                </div>

                <button 
                  onClick={handleOpenShift}
                  disabled={!selectedTerminal}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Play size={16} className="fill-current" /> Open Shift
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
