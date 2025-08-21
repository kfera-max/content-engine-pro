import React, { useState } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { User, UserTier } from '../../../types';
import { TrashIcon } from '../../icons/TrashIcon';
import { PlusIcon } from '../../icons/PlusIcon';

const UserManagementTab: React.FC = () => {
    const { currentUser, users, handleUserTierChange, deleteUser, registerUser } = useAuth();
    const currentUserSafe = currentUser!;
    const isSuperAdmin = currentUserSafe.tier === UserTier.SUPER_ADMIN;
    
    const [showAddUser, setShowAddUser] = useState(false);
    const [newUserEmail, setNewUserEmail] = useState('');
    const [newUserName, setNewUserName] = useState('');
    const [newUserPassword, setNewUserPassword] = useState('');
    const [newUserTier, setNewUserTier] = useState<UserTier>(UserTier.FREE);
    const [addUserError, setAddUserError] = useState('');
    const [isAdding, setIsAdding] = useState(false);

    const handleExportCsv = () => {
        const headers = ['id', 'email', 'tier', 'joinDate'];
        const csvRows = [
            headers.join(','),
            ...users.map(user => headers.map(fieldName => JSON.stringify(user[fieldName as keyof User])).join(','))
        ];
        const csvString = csvRows.join('\n');
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `cep-users-${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleDeleteUser = (user: User) => {
        if (window.confirm(`Are you sure you want to delete user ${user.email}? This action cannot be undone.`)) {
            deleteUser(user.id);
        }
    };

    const handleAddUser = async () => {
        setAddUserError('');
        setIsAdding(true);
        
        try {
            if (!newUserEmail || !newUserName || !newUserPassword) {
                throw new Error('All fields are required.');
            }
            
            if (newUserPassword.length < 6) {
                throw new Error('Password must be at least 6 characters.');
            }
            
            await registerUser(newUserEmail, newUserName, newUserPassword, newUserTier);
            
            // Reset form
            setNewUserEmail('');
            setNewUserName('');
            setNewUserPassword('');
            setNewUserTier(UserTier.FREE);
            setShowAddUser(false);
        } catch (error) {
            setAddUserError(error instanceof Error ? error.message : 'Failed to add user');
        } finally {
            setIsAdding(false);
        }
    };

    return (
        <section>
            <div className="flex justify-between items-center mb-3">
                <h3 className="text-lg font-semibold text-accent">User Management</h3>
                <div className="flex gap-2">
                    {isSuperAdmin && (
                        <button 
                            onClick={() => setShowAddUser(!showAddUser)} 
                            className="px-3 py-1.5 text-sm bg-success hover:bg-success/90 rounded-md font-semibold flex items-center gap-1"
                        >
                            <PlusIcon className="h-4 w-4" />
                            Add User
                        </button>
                    )}
                    <button onClick={handleExportCsv} className="px-3 py-1.5 text-sm bg-primary hover:bg-primary/90 rounded-md font-semibold">Export to CSV</button>
                </div>
            </div>
            
            {showAddUser && isSuperAdmin && (
                <div className="bg-card rounded-lg p-4 mb-4 border border-border">
                    <h4 className="text-md font-semibold mb-3">Register New User</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-medium text-muted-foreground mb-1">Email</label>
                            <input 
                                type="email"
                                value={newUserEmail}
                                onChange={(e) => setNewUserEmail(e.target.value)}
                                className="w-full bg-secondary border border-border rounded-md px-3 py-2 text-foreground"
                                placeholder="user@example.com"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-muted-foreground mb-1">Name</label>
                            <input 
                                type="text"
                                value={newUserName}
                                onChange={(e) => setNewUserName(e.target.value)}
                                className="w-full bg-secondary border border-border rounded-md px-3 py-2 text-foreground"
                                placeholder="Full Name"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-muted-foreground mb-1">Password</label>
                            <input 
                                type="password"
                                value={newUserPassword}
                                onChange={(e) => setNewUserPassword(e.target.value)}
                                className="w-full bg-secondary border border-border rounded-md px-3 py-2 text-foreground"
                                placeholder="At least 6 characters"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-muted-foreground mb-1">User Tier</label>
                            <select 
                                value={newUserTier}
                                onChange={(e) => setNewUserTier(e.target.value as UserTier)}
                                className="w-full bg-secondary border border-border rounded-md px-3 py-2 text-foreground"
                            >
                                {Object.values(UserTier).map(tier => (
                                    <option key={tier} value={tier}>{tier}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    {addUserError && (
                        <div className="mt-3 p-2 bg-destructive/20 border border-destructive text-destructive rounded-md text-sm">
                            {addUserError}
                        </div>
                    )}
                    <div className="mt-4 flex gap-2">
                        <button 
                            onClick={handleAddUser}
                            disabled={isAdding}
                            className="px-4 py-2 bg-primary hover:bg-primary/90 rounded-md font-semibold disabled:bg-muted disabled:cursor-not-allowed"
                        >
                            {isAdding ? 'Adding...' : 'Add User'}
                        </button>
                        <button 
                            onClick={() => {
                                setShowAddUser(false);
                                setAddUserError('');
                                setNewUserEmail('');
                                setNewUserName('');
                                setNewUserPassword('');
                                setNewUserTier(UserTier.FREE);
                            }}
                            className="px-4 py-2 bg-secondary hover:bg-secondary/80 rounded-md"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}
            <div className="bg-card rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                    <thead className="bg-secondary/50">
                        <tr>
                            <th className="text-left p-3 font-semibold">User ID</th>
                            <th className="text-left p-3 font-semibold">Email</th>
                            <th className="text-left p-3 font-semibold">Join Date</th>
                            <th className="text-left p-3 font-semibold">Tier</th>
                            {isSuperAdmin && <th className="text-center p-3 font-semibold">Actions</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {users.sort((a,b) => a.id.localeCompare(b.id)).map(user => {
                            const canBeManaged = isSuperAdmin ? user.id !== currentUserSafe.id : user.tier !== UserTier.ADMIN && user.tier !== UserTier.SUPER_ADMIN;
                            const isSelf = user.id === currentUserSafe.id;
                            return (
                                <tr key={user.id} className="border-b border-border hover:bg-secondary/30">
                                    <td className="p-3 text-muted-foreground font-mono text-xs">{user.id}</td>
                                    <td className="p-3">{user.email}</td>
                                    <td className="p-3 text-muted-foreground">{new Date(user.joinDate).toLocaleDateString()}</td>
                                    <td className="p-3">
                                        <select 
                                            value={user.tier} 
                                            onChange={(e) => handleUserTierChange(user.id, e.target.value as UserTier)}
                                            disabled={!canBeManaged}
                                            className="bg-secondary border-border rounded-md px-2 py-1 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {Object.values(UserTier).map(tier => <option key={tier} value={tier}>{tier}</option>)}
                                        </select>
                                    </td>
                                    {isSuperAdmin && (
                                        <td className="p-3 text-center">
                                            <button 
                                                onClick={() => handleDeleteUser(user)} 
                                                disabled={isSelf}
                                                className="p-1 text-muted-foreground hover:text-destructive disabled:text-muted-foreground disabled:cursor-not-allowed"
                                                title={isSelf ? "Cannot delete your own account" : "Delete User"}
                                            >
                                                <TrashIcon className="h-5 w-5"/>
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
        </section>
    );
};

export default UserManagementTab;