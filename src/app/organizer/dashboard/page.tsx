'use client';

import { useState, useEffect } from 'react';
import { useSession } from '@/hooks/useSession';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Calendar, Users, BarChart3, Sparkles, Plus, ArrowRight, Clock, X, Ticket, Activity } from 'lucide-react';

export default function OrganizerDashboard() {
  const { user, isLoading } = useSession();
  const router = useRouter();

  const [events, setEvents] = useState<any[]>([]);
  const [pageLoading, setPageLoading] = useState(true);

  // Create Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', date: '', time: '', capacity: '', location: '', description: '' });
  const [createLoading, setCreateLoading] = useState(false);

  // Edit/Delete Modal State
  const [editingEvent, setEditingEvent] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({ name: '', date: '', time: '', capacity: '', location: '', description: '' });
  const [editLoading, setEditLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        router.push('/login');
      } else if (user.role !== 'organizer') {
        router.push('/'); // Redirect attendees away
      } else {
        fetchEvents();
      }
    }
  }, [user, isLoading]);

  const fetchEvents = async () => {
    try {
      const res = await fetch('/api/events?mine=true');
      const data = await res.json();
      if (res.ok) {
        setEvents(data.events);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setPageLoading(false);
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateLoading(true);

    const finalDateStr = `${createForm.date}T${createForm.time}:00`;

    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: createForm.name,
          date: finalDateStr,
          capacity: parseInt(createForm.capacity),
          location: createForm.location,
          description: createForm.description
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to create event');
      }

      setCreateForm({ name: '', date: '', time: '', capacity: '', location: '', description: '' });
      setIsCreateModalOpen(false);
      toast.success('Event created successfully');
      fetchEvents();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setCreateLoading(false);
    }
  };

  const openEditModal = (e: React.MouseEvent, event: any) => {
    e.preventDefault();
    const dateObj = new Date(event.date);
    const dateStr = dateObj.toISOString().split('T')[0];
    const timeStr = dateObj.toTimeString().slice(0, 5); 
    
    setEditingEvent(event);
    setEditForm({ name: event.name, date: dateStr, time: timeStr, capacity: event.capacity.toString(), location: event.location || '', description: event.description || '' });
  };

  const closeEditModal = () => {
    setEditingEvent(null);
    setEditForm({ name: '', date: '', time: '', capacity: '', location: '', description: '' });
  };

  const handleUpdateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent) return;
    setEditLoading(true);

    const finalDateStr = `${editForm.date}T${editForm.time}:00`;

    try {
      const res = await fetch(`/api/events/${editingEvent._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editForm.name,
          date: finalDateStr,
          capacity: parseInt(editForm.capacity),
          location: editForm.location,
          description: editForm.description
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update event');

      toast.success('Event updated successfully');
      closeEditModal();
      fetchEvents();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (!editingEvent) return;
    
    if (!confirm('Are you sure you want to delete this event? This will permanently delete all associated registrations. This action cannot be undone.')) {
      return;
    }

    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/events/${editingEvent._id}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete event');

      toast.success('Event deleted successfully');
      closeEditModal();
      fetchEvents();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setDeleteLoading(false);
    }
  };

  // Telemetry Calculations
  const totalEvents = events.length;
  const totalRegistrations = events.reduce((acc, ev) => acc + (ev.registeredCount || 0), 0);
  const totalCapacity = events.reduce((acc, ev) => acc + (ev.capacity || 0), 0);
  const upcomingEvents = events.filter(e => new Date(e.date) > new Date()).length;
  const occupancyRate = totalCapacity > 0 ? Math.round((totalRegistrations / totalCapacity) * 100) : 0;

  if (isLoading) {
    return null;
  }

  return (
    <main className="min-h-screen bg-slate-50 pb-20 font-sans text-slate-900">
      <div className="max-w-7xl mx-auto px-6 md:px-10 py-8">
        
        {/* Step 1: Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
            <p className="mt-1 text-sm font-normal text-slate-600">
              Manage your events, view analytics, and access insights.
            </p>
          </div>
          <button 
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-colors active:scale-98"
          >
            + Create Event
          </button>
        </div>

        {/* Step 2: Telemetry Strip (4 Columns) */}
        {pageLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-10">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm animate-pulse">
                <div className="h-4 bg-slate-200 rounded w-1/3 mb-4"></div>
                <div className="h-8 bg-slate-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-10">
            {/* Card 1: Total Events */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="text-xs font-medium uppercase tracking-wide text-slate-400 mb-2">Total Events</h3>
              <p className={`text-4xl font-bold ${totalEvents > 0 ? 'text-slate-900' : 'text-slate-400'}`}>
                {totalEvents}
              </p>
            </div>
            
            {/* Card 2: Upcoming */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="text-xs font-medium uppercase tracking-wide text-slate-400 mb-2">Upcoming</h3>
              <p className={`text-4xl font-bold ${upcomingEvents > 0 ? 'text-slate-900' : 'text-slate-400'}`}>
                {upcomingEvents}
              </p>
            </div>

            {/* Card 3: Total Attendees */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="text-xs font-medium uppercase tracking-wide text-slate-400 mb-2">Total Attendees</h3>
              <p className={`text-4xl font-bold ${totalRegistrations > 0 ? 'text-slate-900' : 'text-slate-400'}`}>
                {totalRegistrations}
              </p>
            </div>

            {/* Card 4: Avg Occupancy */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="text-xs font-medium uppercase tracking-wide text-slate-400 mb-2">Avg Occupancy</h3>
              <p className={`text-4xl font-bold ${occupancyRate > 70 ? 'text-emerald-600' : occupancyRate >= 30 ? 'text-amber-500' : 'text-slate-400'}`}>
                {occupancyRate}%
              </p>
            </div>
          </div>
        )}

        {/* Event List Layout */}
        <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Event Directory</h2>
            </div>
            
            {pageLoading ? (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                {[1, 2, 3].map(i => (
                  <div key={i} className="p-4 border-b border-slate-100 animate-pulse flex justify-between items-center">
                    <div className="space-y-3 w-1/2">
                      <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                      <div className="h-3 bg-slate-200 rounded w-1/2"></div>
                    </div>
                    <div className="h-8 w-24 bg-slate-200 rounded"></div>
                  </div>
                ))}
              </div>
            ) : events.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 border-dashed p-12 flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mb-4">
                  <Ticket className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900">No events found</h3>
                <p className="text-sm text-slate-500 mt-1 max-w-sm mb-6">You haven't created any events yet. Get started by setting up your first event.</p>
                <button 
                  onClick={() => setIsCreateModalOpen(true)}
                  className="bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  Create your first event
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="px-6 py-3 font-medium text-slate-500">Name</th>
                        <th className="px-6 py-3 font-medium text-slate-500">Date & Time</th>
                        <th className="px-6 py-3 font-medium text-slate-500">Registration</th>
                        <th className="px-6 py-3 font-medium text-slate-500 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {events.map((event) => {
                        const occupancy = event.capacity > 0 ? (event.registeredCount / event.capacity) * 100 : 0;
                        return (
                          <tr key={event._id} className="hover:bg-slate-50 transition-colors group">
                            <td className="px-6 py-4">
                              <Link href={`/organizer/events/${event._id}`} className="font-semibold text-slate-900 hover:text-indigo-600 block">
                                {event.name}
                              </Link>
                            </td>
                            <td className="px-6 py-4 text-slate-500">
                              {new Date(event.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} at {new Date(event.date).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <span className="text-slate-900 font-medium">{event.registeredCount || 0}</span>
                                <span className="text-slate-400">/ {event.capacity}</span>
                                {/* Mini progress bar */}
                                <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden flex-shrink-0">
                                  <div 
                                    className={`h-full rounded-full ${occupancy >= 100 ? 'bg-red-500' : occupancy > 75 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                    style={{ width: `${Math.min(occupancy, 100)}%` }}
                                  ></div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button 
                                  onClick={(e) => openEditModal(e, event)}
                                  className="text-slate-400 hover:text-slate-900 p-1.5 rounded-md hover:bg-slate-100 transition-colors"
                                >
                                  Edit
                                </button>
                                <Link 
                                  href={`/organizer/events/${event._id}`}
                                  className="inline-flex items-center justify-center text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-md font-medium transition-colors"
                                >
                                  Manage
                                </Link>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

      {/* --- MODALS --- */}

      {/* Create Event Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" onClick={() => setIsCreateModalOpen(false)}></div>
          
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-white sticky top-0 z-10">
              <h3 className="text-lg font-semibold text-slate-900">Create New Event</h3>
              <button onClick={() => setIsCreateModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 rounded-md hover:bg-slate-50 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto">
              <form id="create-event-form" onSubmit={handleCreateEvent} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Event Name</label>
                  <input type="text" required
                    className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition-all sm:text-sm"
                    placeholder="e.g. Annual Tech Conference"
                    value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
                  <textarea rows={3}
                    className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition-all sm:text-sm"
                    placeholder="Describe your event..."
                    value={createForm.description} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Date</label>
                    <input type="date" required
                      className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition-all sm:text-sm"
                      value={createForm.date} onChange={(e) => setCreateForm({ ...createForm, date: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Time</label>
                    <input type="time" required
                      className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition-all sm:text-sm"
                      value={createForm.time} onChange={(e) => setCreateForm({ ...createForm, time: e.target.value })} />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Venue / Location</label>
                  <input type="text"
                    className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition-all sm:text-sm"
                    placeholder="e.g. Main Hall"
                    value={createForm.location} onChange={(e) => setCreateForm({ ...createForm, location: e.target.value })} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Total Capacity</label>
                  <input type="number" min="1" required
                    className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition-all sm:text-sm"
                    placeholder="e.g. 500"
                    value={createForm.capacity} onChange={(e) => setCreateForm({ ...createForm, capacity: e.target.value })} />
                </div>
              </form>
            </div>
            
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3 sticky bottom-0">
              <button type="button" onClick={() => setIsCreateModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-200 transition-colors">
                Cancel
              </button>
              <button type="submit" form="create-event-form" disabled={createLoading}
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-600/50 transition-colors shadow-sm disabled:opacity-50">
                {createLoading ? 'Creating...' : 'Create Event'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Event Modal */}
      {editingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" onClick={closeEditModal}></div>
          
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-white sticky top-0 z-10">
              <h3 className="text-lg font-semibold text-slate-900">Edit Event</h3>
              <button onClick={closeEditModal} className="text-slate-400 hover:text-slate-600 p-1 rounded-md hover:bg-slate-50 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto">
              <form id="edit-event-form" onSubmit={handleUpdateEvent} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Event Name</label>
                  <input type="text" required
                    className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition-all sm:text-sm"
                    value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
                  <textarea rows={3}
                    className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition-all sm:text-sm"
                    placeholder="Describe your event..."
                    value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Date</label>
                    <input type="date" required
                      className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition-all sm:text-sm"
                      value={editForm.date} onChange={(e) => setEditForm({ ...editForm, date: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Time</label>
                    <input type="time" required
                      className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition-all sm:text-sm"
                      value={editForm.time} onChange={(e) => setEditForm({ ...editForm, time: e.target.value })} />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Venue / Location</label>
                  <input type="text"
                    className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition-all sm:text-sm"
                    placeholder="e.g. Main Hall"
                    value={editForm.location} onChange={(e) => setEditForm({ ...editForm, location: e.target.value })} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Capacity</label>
                  <input type="number" min={editingEvent.registeredCount} required
                    className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition-all sm:text-sm"
                    value={editForm.capacity} onChange={(e) => setEditForm({ ...editForm, capacity: e.target.value })} />
                  <p className="mt-1.5 text-xs text-slate-500 font-medium flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> 
                    Currently registered: {editingEvent.registeredCount || 0}
                  </p>
                </div>
              </form>

              <div className="mt-8 pt-6 border-t border-red-100 bg-red-50/50 -mx-6 px-6 pb-6">
                <h4 className="text-sm font-semibold text-red-900 mb-1">Danger Zone</h4>
                <p className="text-xs text-red-700 mb-3">Deleting this event is permanent and removes all attendee registrations.</p>
                <button type="button" onClick={handleDeleteEvent} disabled={deleteLoading}
                  className="w-full px-4 py-2 text-sm font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 hover:border-red-300 focus:outline-none focus:ring-2 focus:ring-red-500/50 transition-colors disabled:opacity-50">
                  {deleteLoading ? 'Deleting Event...' : 'Delete Event Permanently'}
                </button>
              </div>
            </div>
            
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3 sticky bottom-0">
              <button type="button" onClick={closeEditModal}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-200 transition-colors">
                Cancel
              </button>
              <button type="submit" form="edit-event-form" disabled={editLoading}
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-600/50 transition-colors shadow-sm disabled:opacity-50">
                {editLoading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      </div>
    </main>
  );
}
