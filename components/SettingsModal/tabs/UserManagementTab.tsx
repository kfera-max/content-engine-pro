import React from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { User, UserTier } from '../../../types';
import { TrashIcon } from '../../icons/TrashIcon';

const UserManagementTab: React.FC = () => {
    const { currentUser, users, handleUserTierChange, deleteUser } = useAuth();
    const currentUserSafe = currentUser!;
    const isSuperAdmin = currentUserSafe.tier === UserTier.SUPER_ADMIN;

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

    return (
        <section>
            <div className="flex justify-between items-center mb-3">
                <h3 className="text-lg font-semibold text-purple-300">User Management</h3>
                <button onClick={handleExportCsv} className="px-3 py-1.5 text-sm bg-primary hover:bg-primary/90 rounded-md font-semibold">Export to CSV</button>
            </div>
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