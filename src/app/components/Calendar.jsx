import { useState } from "react";
import { useOutletContext } from "react-router";
import { 
  ChevronDown, Plus, Filter, Calendar as CalendarIcon, X, Edit, Trash2, ShieldAlert, AlignLeft, Clock, Tag, ChevronLeft, ChevronRight
} from "lucide-react";

const monthNames = [
  "January", "February", "March", "April", "May", "June", 
  "July", "August", "September", "October", "November", "December"
];
const yearsRange = [2024, 2025, 2026, 2027, 2028, 2029, 2030];

export function Calendar() {
  const { 
    eventsList, setEventsList, 
    triggerToast 
  } = useOutletContext();

  // Dynamic Month & Year State (Initializes to May 2026)
  const [currentMonth, setCurrentMonth] = useState(4); // 4 = May
  const [currentYear, setCurrentYear] = useState(2026);
  
  const [filterType, setFilterType] = useState("All");

  // Date picker popover states
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [pickerView, setPickerView] = useState("months");

  // Popup Modal Toggles
  const [isAddEventOpen, setIsAddEventOpen] = useState(false);
  const [isViewEventOpen, setIsViewEventOpen] = useState(false);
  const [isEditEventOpen, setIsEditEventOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);

  // Active / Selected Event
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Form States (New and Edit)
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("09:00 AM");
  const [type, setType] = useState("Meeting");
  const [day, setDay] = useState(15);
  const [description, setDescription] = useState("");

  // Easy Month navigation
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
  };

  // Handle Add New Agenda
  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!title) return;

    const newEvent = {
      id: `ce-${Date.now()}`,
      title,
      time,
      type,
      day: Number(day),
      month: currentMonth,
      year: currentYear,
      description: description || "No additional notes provided."
    };

    setEventsList(prev => [...prev, newEvent]);
    setIsAddEventOpen(false);
    triggerToast("maintenance", "Agenda Scheduled", `"${title}" added for ${monthNames[currentMonth]} ${day}`);

    // Reset fields
    setTitle("");
    setTime("09:00 AM");
    setType("Meeting");
    setDay(15);
    setDescription("");
  };

  // Open Details View Modal
  const handleEventClick = (event, e) => {
    e.stopPropagation();
    setSelectedEvent(event);
    setIsViewEventOpen(true);
  };

  // Open Edit Modal from details modal
  const handleOpenEdit = () => {
    if (!selectedEvent) return;
    setTitle(selectedEvent.title);
    setTime(selectedEvent.time);
    setType(selectedEvent.type);
    setDay(selectedEvent.day);
    setDescription(selectedEvent.description || "");
    setIsViewEventOpen(false);
    setIsEditEventOpen(true);
  };

  // Handle Edit Submit
  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!title || !selectedEvent) return;

    setEventsList(prev => prev.map(item => {
      if (item.id === selectedEvent.id) {
        return {
          ...item,
          title,
          time,
          type,
          day: Number(day),
          description
        };
      }
      return item;
    }));

    setIsEditEventOpen(false);
    setSelectedEvent(null);
    triggerToast("maintenance", "Agenda Updated", "The agenda details have been updated.");
    
    // Reset Form
    setTitle("");
    setTime("09:00 AM");
    setType("Meeting");
    setDay(15);
    setDescription("");
  };

  // Handle Delete Confirmation Modal
  const handleOpenDeleteConfirm = () => {
    setIsViewEventOpen(false);
    setIsDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!selectedEvent) return;
    setEventsList(prev => prev.filter(item => item.id !== selectedEvent.id));
    triggerToast("stock", "Agenda Deleted", `"${selectedEvent.title}" removed from schedule.`);
    setIsDeleteConfirmOpen(false);
    setSelectedEvent(null);
  };

  // Calendar calculations dynamically matching month & year
  const getDaysInMonth = (year, month) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getStartDayOffset = (year, month) => {
    return new Date(year, month, 1).getDay();
  };

  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const startDayOffset = getStartDayOffset(currentYear, currentMonth);
  
  const gridCells = [];
  
  // Previous month padding
  const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
  const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
  const daysInPrevMonth = getDaysInMonth(prevYear, prevMonth);
  
  for (let i = daysInPrevMonth - startDayOffset + 1; i <= daysInPrevMonth; i++) {
    if (startDayOffset > 0) {
      gridCells.push({ dayNumber: i, month: prevMonth, year: prevYear, currentMonth: false });
    }
  }
  
  // Current month days
  for (let i = 1; i <= daysInMonth; i++) {
    gridCells.push({ dayNumber: i, month: currentMonth, year: currentYear, currentMonth: true });
  }

  // Next month padding (make grid uniform 42 cells representing 6 rows)
  const nextMonth = currentMonth === 11 ? 0 : currentMonth + 1;
  const nextYear = currentMonth === 11 ? currentYear + 1 : currentYear;
  const totalCells = gridCells.length;
  const remainingCells = 42 - totalCells;
  for (let i = 1; i <= remainingCells; i++) {
    gridCells.push({ dayNumber: i, month: nextMonth, year: nextYear, currentMonth: false });
  }

  const getEventsForDay = (dayNum, monthNum, yearNum) => {
    return eventsList.filter(event => {
      const evMonth = event.month !== undefined ? event.month : 4;
      const evYear = event.year !== undefined ? event.year : 2026;
      return event.day === dayNum && 
             evMonth === monthNum && 
             evYear === yearNum && 
             (filterType === "All" || event.type === filterType);
    });
  };

  const eventBadgeColors = {
    Maintenance: "bg-blue-100 text-blue-600 border-blue-200",
    Meeting: "bg-purple-100 text-purple-600 border-purple-200",
    Training: "bg-orange-100 text-orange-600 border-orange-200",
    Event: "bg-pink-100 text-pink-600 border-pink-200",
    "Guest Service": "bg-emerald-100 text-emerald-600 border-emerald-200",
  };

  return (
    <div className="p-5 flex flex-col gap-6 w-full bg-gray-50/50">
      
      {/* Calendar Header Control Row - Now shows static page title instead of date */}
      <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full">
        <div>
          <h2 className="text-gray-900 text-sm font-bold">
            Calendar Schedule
          </h2>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">Hotel agendas, maintenance & events schedule</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <select 
              value={filterType} 
              onChange={(e) => setFilterType(e.target.value)}
              className="text-[10px] border border-gray-100 bg-gray-50 rounded-xl pl-6 pr-8 py-2 outline-none font-semibold text-gray-500 focus:bg-white focus:border-amber-400 appearance-none cursor-pointer"
            >
              <option value="All">All Types</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Meeting">Meeting</option>
              <option value="Training">Training</option>
              <option value="Event">Event</option>
              <option value="Guest Service">Guest Service</option>
            </select>
            <Filter className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={10} />
          </div>

          <button 
            onClick={() => {
              setTitle("");
              setTime("09:00 AM");
              setType("Meeting");
              setDay(15);
              setDescription("");
              setIsAddEventOpen(true);
            }}
            className="flex items-center gap-1.5 bg-blue-500 hover:bg-blue-600 text-white text-[10px] font-semibold px-4.5 py-2.5 rounded-full shadow-md shadow-blue-500/10 transition-all hover:-translate-y-0.5 active:translate-y-0 shrink-0 cursor-pointer"
          >
            <Plus size={11} /> New Agenda
          </button>
        </div>
      </div>

      {/* Calendar Grid Wrapper Card */}
      <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden p-6 w-full">
        
        {/* Centered Month Selection Nav Row with Custom Date Picker */}
        <div className="flex justify-center items-center gap-4 mb-6 border-b border-gray-50 pb-5 relative">
          
          {/* Previous Month Chevron */}
          <button 
            onClick={handlePrevMonth}
            className="p-2 border border-gray-100 rounded-xl hover:bg-gray-50 text-gray-500 hover:text-gray-800 transition-all cursor-pointer shadow-sm shrink-0"
            title="Previous Month"
          >
            <ChevronLeft size={16} />
          </button>

          {/* Clickable Month/Year Heading (Centered) */}
          <div className="relative">
            <button 
              onClick={() => {
                setIsDatePickerOpen(!isDatePickerOpen);
                setPickerView("months");
              }}
              className="text-gray-900 text-sm font-bold flex items-center gap-1.5 px-4 py-2 hover:bg-gray-50 rounded-xl transition-all cursor-pointer select-none"
            >
              {monthNames[currentMonth]} {currentYear}
              <ChevronDown size={12} className="text-gray-400" />
            </button>

            {/* Custom Date Picker Popover */}
            {isDatePickerOpen && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setIsDatePickerOpen(false)} />
                <div className="absolute top-12 left-1/2 -translate-x-1/2 bg-white border border-gray-100 rounded-2xl p-4 shadow-xl z-30 w-64 animate-slide-up text-gray-700">
                  
                  {pickerView === "months" ? (
                    <div>
                      {/* Months view header */}
                      <div className="flex justify-between items-center border-b border-gray-50 pb-2 mb-3">
                        <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Select Month</span>
                        <button 
                          type="button"
                          onClick={() => setPickerView("years")}
                          className="text-[10px] font-bold text-blue-500 hover:text-blue-600 flex items-center gap-0.5 cursor-pointer bg-blue-50 px-2.5 py-0.5 rounded-lg"
                        >
                          Year: {currentYear} <ChevronDown size={8} />
                        </button>
                      </div>

                      {/* Months view grid */}
                      <div className="grid grid-cols-3 gap-1.5">
                        {monthNames.map((name, idx) => (
                          <button
                            key={name}
                            type="button"
                            onClick={() => {
                              setCurrentMonth(idx);
                              setIsDatePickerOpen(false);
                            }}
                            className={`text-[10px] font-semibold py-2 rounded-xl transition-all cursor-pointer ${
                              currentMonth === idx 
                                ? "bg-blue-500 text-white shadow-md shadow-blue-500/10" 
                                : "bg-gray-50 hover:bg-gray-100 text-gray-700"
                            }`}
                          >
                            {name.slice(0, 3)}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div>
                      {/* Years view header */}
                      <div className="flex justify-between items-center border-b border-gray-50 pb-2 mb-3">
                        <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Select Year</span>
                        <button 
                          type="button"
                          onClick={() => setPickerView("months")}
                          className="text-[10px] font-bold text-gray-500 hover:text-gray-700 flex items-center gap-0.5 cursor-pointer bg-gray-50 px-2 py-0.5 rounded-lg"
                        >
                          &larr; Months
                        </button>
                      </div>

                      {/* Years view grid */}
                      <div className="grid grid-cols-3 gap-1.5">
                        {yearsRange.map((y) => (
                          <button
                            key={y}
                            type="button"
                            onClick={() => {
                              setCurrentYear(y);
                              setPickerView("months");
                            }}
                            className={`text-[10px] font-semibold py-2 rounded-xl transition-all cursor-pointer ${
                              currentYear === y 
                                ? "bg-blue-500 text-white shadow-md shadow-blue-500/10" 
                                : "bg-gray-50 hover:bg-gray-100 text-gray-700"
                            }`}
                          >
                            {y}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              </>
            )}
          </div>

          {/* Next Month Chevron */}
          <button 
            onClick={handleNextMonth}
            className="p-2 border border-gray-100 rounded-xl hover:bg-gray-50 text-gray-500 hover:text-gray-800 transition-all cursor-pointer shadow-sm shrink-0"
            title="Next Month"
          >
            <ChevronRight size={16} />
          </button>

        </div>

        {/* Weekday Labels */}
        <div className="grid grid-cols-7 text-center font-bold text-[10px] text-gray-400 pb-3.5 border-b border-gray-50">
          <div>Sun</div>
          <div>Mon</div>
          <div>Tue</div>
          <div className="text-blue-500">Today</div>
          <div>Thu</div>
          <div>Fri</div>
          <div>Sat</div>
        </div>

        {/* Days Grid - cells are properly proportioned, showing full month without truncation */}
        <div className="grid grid-cols-7 border-l border-t border-gray-50 mt-1">
          {gridCells.map((cell, idx) => {
            const dayEvents = getEventsForDay(cell.dayNumber, cell.month, cell.year);
            const isToday = cell.currentMonth && cell.dayNumber === 15 && cell.month === 4 && cell.year === 2026; 

            return (
              <div 
                key={idx} 
                className={`min-h-[110px] border-r border-b border-gray-50 p-2 flex flex-col justify-between overflow-hidden transition-colors ${
                  !cell.currentMonth ? "bg-gray-50/50 text-gray-300" : "hover:bg-gray-50/30 text-gray-800"
                } ${isToday ? "bg-blue-50/30" : ""}`}
              >
                {/* Day Label */}
                <div className="flex justify-between items-center">
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                    isToday ? "bg-blue-500 text-white" : ""
                  }`}>
                    {cell.dayNumber < 10 ? `0${cell.dayNumber}` : cell.dayNumber}
                  </span>
                </div>

                {/* Events Stack */}
                <div className="flex-1 flex flex-col gap-1 justify-start overflow-y-auto mt-1.5 scrollbar-none">
                  {dayEvents.map(event => (
                    <div 
                      key={event.id}
                      onClick={(e) => handleEventClick(event, e)}
                      className={`px-1.5 py-1 rounded border text-[8px] font-semibold leading-tight truncate cursor-pointer hover:shadow transition-all ${eventBadgeColors[event.type] || "bg-gray-100"}`}
                      title={`${event.title} (${event.time})`}
                    >
                      <p className="truncate">{event.title}</p>
                      <p className="opacity-75 text-[7px] font-sans">{event.time}</p>
                    </div>
                  ))}
                </div>

              </div>
            );
          })}
        </div>
      </div>

      {/* Popup 1: Add New Agenda Modal */}
      {isAddEventOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setIsAddEventOpen(false)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-md text-gray-700 animate-slide-up">
            <div className="flex justify-between items-center mb-5 border-b border-gray-50 pb-3">
              <h3 className="text-gray-900 text-sm font-semibold tracking-wide">Schedule New Agenda</h3>
              <button onClick={() => setIsAddEventOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X size={16} />
              </button>
            </div>
            
            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Agenda Title</label>
                <input 
                  type="text" 
                  value={title} 
                  onChange={(e) => setTitle(e.target.value)} 
                  placeholder="e.g. VIP Reception Desk Audit" 
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all placeholder-gray-400"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Scheduled Time</label>
                  <input 
                    type="text" 
                    value={time} 
                    onChange={(e) => setTime(e.target.value)} 
                    placeholder="e.g. 09:00 AM"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all font-sans placeholder-gray-400"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Day of Month</label>
                  <input 
                    type="number" 
                    value={day} 
                    onChange={(e) => setDay(e.target.value)} 
                    min="1" 
                    max="31"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Agenda Type</label>
                <select 
                  value={type} 
                  onChange={(e) => setType(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-gray-700 outline-none focus:bg-white focus:border-blue-500 transition-all cursor-pointer"
                >
                  <option value="Meeting">Meeting</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Training">Training</option>
                  <option value="Event">Event</option>
                  <option value="Guest Service">Guest Service</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Description / Notes</label>
                <textarea 
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)} 
                  placeholder="Provide checklist items, locations, or notes..."
                  rows="3"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all resize-none placeholder-gray-400"
                />
              </div>

              <div className="border-t border-gray-50 pt-4 mt-4 flex gap-2 justify-end">
                <button 
                  type="button" 
                  onClick={() => setIsAddEventOpen(false)}
                  className="border border-gray-200 hover:bg-gray-50 text-gray-500 font-semibold px-4 py-2.5 rounded-full text-xs transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-blue-500 hover:bg-blue-600 text-white font-semibold px-5 py-2.5 rounded-full text-xs transition-colors shadow-md"
                >
                  Schedule Agenda
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Popup 2: Redesigned Event Details Unique Card Modal */}
      {isViewEventOpen && selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setIsViewEventOpen(false)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-md text-gray-700 animate-slide-up">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center mb-5 border-b border-gray-50 pb-3">
              <div>
                <h3 className="text-gray-900 text-sm font-semibold tracking-wide">Agenda Details</h3>
                <p className="text-[10px] text-gray-400 mt-0.5 font-sans">
                  {monthNames[selectedEvent.month !== undefined ? selectedEvent.month : 4]} {selectedEvent.day}, {selectedEvent.year !== undefined ? selectedEvent.year : 2026}
                </p>
              </div>
              <button onClick={() => setIsViewEventOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X size={16} />
              </button>
            </div>

            {/* Unique Card Body Layout */}
            <div className="space-y-5">
              
              {/* Card Container block for core parameters */}
              <div className="bg-gradient-to-br from-gray-50 to-gray-100/50 border border-gray-100 rounded-2xl p-5 space-y-4">
                {/* Title */}
                <div>
                  <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Agenda Name</p>
                  <h4 className="text-base font-bold text-gray-900 mt-0.5 leading-snug">{selectedEvent.title}</h4>
                </div>

                {/* Time & Type row */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-gray-200/50">
                  <div className="flex items-center gap-1.5 text-xs text-gray-700 font-medium">
                    <Clock size={13} className="text-gray-400" />
                    <span className="font-sans">{selectedEvent.time}</span>
                  </div>

                  <span className={`inline-block px-3 py-1 border rounded-full text-[9px] font-bold uppercase tracking-wider ${eventBadgeColors[selectedEvent.type] || "bg-gray-200/60"}`}>
                    {selectedEvent.type}
                  </span>
                </div>
              </div>

              {/* Description Content */}
              <div className="space-y-1.5">
                <span className="flex items-center gap-1.5 text-[9px] text-gray-400 font-bold uppercase tracking-wider">
                  <AlignLeft size={11} /> Description & Checklist
                </span>
                <div className="w-full bg-white border border-gray-100 rounded-2xl p-4 text-xs text-gray-600 font-medium leading-relaxed shadow-sm min-h-[70px] whitespace-pre-wrap font-sans">
                  {selectedEvent.description || "No additional notes provided for this agenda."}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="border-t border-gray-50 pt-4 flex gap-2 justify-end">
                <button 
                  onClick={handleOpenDeleteConfirm}
                  className="border border-red-200 hover:bg-red-50 text-red-600 font-semibold px-4.5 py-2.5 rounded-full text-xs transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 size={13} /> Delete Agenda
                </button>
                <button 
                  onClick={handleOpenEdit}
                  className="bg-blue-500 hover:bg-blue-600 text-white font-semibold px-5 py-2.5 rounded-full text-xs transition-colors flex items-center gap-1 shadow-md cursor-pointer"
                >
                  <Edit size={13} /> Edit Details
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* Popup 3: Edit Agenda Modal */}
      {isEditEventOpen && selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setIsEditEventOpen(false)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-md text-gray-700 animate-slide-up">
            <div className="flex justify-between items-center mb-5 border-b border-gray-50 pb-3">
              <h3 className="text-gray-900 text-sm font-semibold tracking-wide">Edit Calendar Agenda</h3>
              <button onClick={() => setIsEditEventOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X size={16} />
              </button>
            </div>
            
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Agenda Title</label>
                <input 
                  type="text" 
                  value={title} 
                  onChange={(e) => setTitle(e.target.value)} 
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all font-semibold"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Time</label>
                  <input 
                    type="text" 
                    value={time} 
                    onChange={(e) => setTime(e.target.value)} 
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all font-sans font-semibold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Day of Month</label>
                  <input 
                    type="number" 
                    value={day} 
                    onChange={(e) => setDay(e.target.value)} 
                    min="1" 
                    max="31"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all font-semibold"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Event Type</label>
                <select 
                  value={type} 
                  onChange={(e) => setType(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-gray-700 outline-none focus:bg-white focus:border-blue-500 transition-all cursor-pointer font-semibold"
                >
                  <option value="Meeting">Meeting</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Training">Training</option>
                  <option value="Event">Event</option>
                  <option value="Guest Service">Guest Service</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Description / Notes</label>
                <textarea 
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)} 
                  rows="3"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all resize-none font-semibold"
                />
              </div>

              <div className="border-t border-gray-50 pt-4 mt-4 flex gap-2 justify-end">
                <button 
                  type="button" 
                  onClick={() => setIsEditEventOpen(false)}
                  className="border border-gray-200 hover:bg-gray-50 text-gray-500 font-semibold px-4 py-2.5 rounded-full text-xs transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-blue-500 hover:bg-blue-600 text-white font-semibold px-5 py-2.5 rounded-full text-xs transition-colors shadow-md"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Popup 4: Delete Confirmation Modal */}
      {isDeleteConfirmOpen && selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setIsDeleteConfirmOpen(false)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-sm text-gray-700">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-50 text-red-500 flex items-center justify-center shrink-0">
                <ShieldAlert size={20} />
              </div>
              <div>
                <h3 className="text-gray-900 text-sm font-bold">Remove Agenda</h3>
                <p className="text-[10px] text-gray-400">Confirm Deletion</p>
              </div>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed mb-5 font-medium">
              Are you sure you want to delete <span className="font-bold text-gray-900">"{selectedEvent.title}"</span>? 
              This will remove it from the scheduling calendar list permanently.
            </p>

            <div className="flex gap-3 border-t border-gray-50 pt-4">
              <button 
                type="button" 
                onClick={() => setIsDeleteConfirmOpen(false)}
                className="flex-1 border border-gray-200 hover:bg-gray-50 text-gray-500 font-semibold px-4 py-2.5 rounded-full text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={handleConfirmDelete}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white font-semibold px-4 py-2.5 rounded-full text-xs transition-colors shadow-md shadow-red-500/10 cursor-pointer"
              >
                Delete Agenda
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
