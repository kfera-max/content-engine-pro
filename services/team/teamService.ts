import { supabase } from '../supabase/client';

interface Team {
  id: string;
  name: string;
  description?: string;
  owner_id: string;
  created_at: string;
  updated_at: string;
  settings?: TeamSettings;
  subscription_tier?: 'free' | 'starter' | 'professional' | 'enterprise';
  max_members?: number;
}

interface TeamMember {
  id: string;
  team_id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'member' | 'viewer';
  joined_at: string;
  invited_by?: string;
  status: 'active' | 'invited' | 'suspended';
  permissions?: TeamPermissions;
}

interface TeamInvitation {
  id: string;
  team_id: string;
  email: string;
  role: 'admin' | 'member' | 'viewer';
  invited_by: string;
  invited_at: string;
  expires_at: string;
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  token: string;
}

interface TeamSettings {
  allow_public_join?: boolean;
  require_approval?: boolean;
  default_role?: 'member' | 'viewer';
  features?: {
    collaboration?: boolean;
    analytics?: boolean;
    api_access?: boolean;
    custom_branding?: boolean;
  };
}

interface TeamPermissions {
  can_invite?: boolean;
  can_remove_members?: boolean;
  can_edit_content?: boolean;
  can_delete_content?: boolean;
  can_manage_settings?: boolean;
  can_view_analytics?: boolean;
  can_use_api?: boolean;
}

interface TeamActivity {
  id: string;
  team_id: string;
  user_id: string;
  action: string;
  resource_type?: string;
  resource_id?: string;
  metadata?: any;
  created_at: string;
}

class TeamService {
  // Create a new team
  async createTeam(team: Partial<Team>): Promise<Team> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('teams')
        .insert({
          name: team.name,
          description: team.description,
          owner_id: user.id,
          settings: team.settings || {},
          subscription_tier: team.subscription_tier || 'free',
          max_members: this.getMaxMembersForTier(team.subscription_tier || 'free')
        })
        .select()
        .single();

      if (error) throw error;

      // Add owner as first member
      await this.addTeamMember(data.id, user.id, 'owner', user.id);

      return data;
    } catch (error) {
      console.error('Error creating team:', error);
      throw error;
    }
  }

  // Get team by ID
  async getTeam(teamId: string): Promise<Team> {
    try {
      const { data, error } = await supabase
        .from('teams')
        .select('*')
        .eq('id', teamId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error fetching team:', error);
      throw error;
    }
  }

  // Get user's teams
  async getUserTeams(userId?: string): Promise<Team[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const targetUserId = userId || user?.id;

      if (!targetUserId) throw new Error('User not authenticated');

      // Get team IDs where user is a member
      const { data: memberships, error: memberError } = await supabase
        .from('team_members')
        .select('team_id')
        .eq('user_id', targetUserId)
        .eq('status', 'active');

      if (memberError) throw memberError;

      if (!memberships || memberships.length === 0) {
        return [];
      }

      const teamIds = memberships.map(m => m.team_id);

      // Get team details
      const { data: teams, error: teamsError } = await supabase
        .from('teams')
        .select('*')
        .in('id', teamIds);

      if (teamsError) throw teamsError;
      return teams || [];
    } catch (error) {
      console.error('Error fetching user teams:', error);
      throw error;
    }
  }

  // Update team
  async updateTeam(teamId: string, updates: Partial<Team>): Promise<Team> {
    try {
      const { data, error } = await supabase
        .from('teams')
        .update({
          name: updates.name,
          description: updates.description,
          settings: updates.settings,
          updated_at: new Date().toISOString()
        })
        .eq('id', teamId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error updating team:', error);
      throw error;
    }
  }

  // Delete team
  async deleteTeam(teamId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('teams')
        .delete()
        .eq('id', teamId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error deleting team:', error);
      throw error;
    }
  }

  // Add team member
  async addTeamMember(
    teamId: string,
    userId: string,
    role: 'owner' | 'admin' | 'member' | 'viewer',
    invitedBy: string
  ): Promise<TeamMember> {
    try {
      // Check if team has reached member limit
      const team = await this.getTeam(teamId);
      const currentMembers = await this.getTeamMembers(teamId);

      if (team.max_members && currentMembers.length >= team.max_members) {
        throw new Error('Team has reached maximum member limit');
      }

      const { data, error } = await supabase
        .from('team_members')
        .insert({
          team_id: teamId,
          user_id: userId,
          role,
          invited_by: invitedBy,
          status: 'active',
          permissions: this.getDefaultPermissionsForRole(role)
        })
        .select()
        .single();

      if (error) throw error;

      // Log activity
      await this.logActivity(teamId, invitedBy, 'member_added', 'user', userId);

      return data;
    } catch (error) {
      console.error('Error adding team member:', error);
      throw error;
    }
  }

  // Get team members
  async getTeamMembers(teamId: string): Promise<TeamMember[]> {
    try {
      const { data, error } = await supabase
        .from('team_members')
        .select(`
          *,
          users:user_id (
            id,
            email,
            user_metadata
          )
        `)
        .eq('team_id', teamId)
        .eq('status', 'active');

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching team members:', error);
      throw error;
    }
  }

  // Update member role
  async updateMemberRole(
    teamId: string,
    userId: string,
    newRole: 'admin' | 'member' | 'viewer'
  ): Promise<TeamMember> {
    try {
      const { data, error } = await supabase
        .from('team_members')
        .update({
          role: newRole,
          permissions: this.getDefaultPermissionsForRole(newRole)
        })
        .eq('team_id', teamId)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;

      // Log activity
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await this.logActivity(teamId, user.id, 'role_updated', 'user', userId, { new_role: newRole });
      }

      return data;
    } catch (error) {
      console.error('Error updating member role:', error);
      throw error;
    }
  }

  // Remove team member
  async removeTeamMember(teamId: string, userId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('team_members')
        .delete()
        .eq('team_id', teamId)
        .eq('user_id', userId);

      if (error) throw error;

      // Log activity
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await this.logActivity(teamId, user.id, 'member_removed', 'user', userId);
      }

      return true;
    } catch (error) {
      console.error('Error removing team member:', error);
      throw error;
    }
  }

  // Create team invitation
  async createInvitation(
    teamId: string,
    email: string,
    role: 'admin' | 'member' | 'viewer'
  ): Promise<TeamInvitation> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Generate unique token
      const token = this.generateInvitationToken();

      // Set expiration to 7 days from now
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);

      const { data, error } = await supabase
        .from('team_invitations')
        .insert({
          team_id: teamId,
          email,
          role,
          invited_by: user.id,
          expires_at: expiresAt.toISOString(),
          status: 'pending',
          token
        })
        .select()
        .single();

      if (error) throw error;

      // Send invitation email (implement email service)
      await this.sendInvitationEmail(email, data);

      // Log activity
      await this.logActivity(teamId, user.id, 'invitation_sent', 'email', email);

      return data;
    } catch (error) {
      console.error('Error creating invitation:', error);
      throw error;
    }
  }

  // Accept invitation
  async acceptInvitation(token: string): Promise<Team> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Get invitation
      const { data: invitation, error: inviteError } = await supabase
        .from('team_invitations')
        .select('*')
        .eq('token', token)
        .eq('status', 'pending')
        .single();

      if (inviteError) throw inviteError;

      // Check if invitation is expired
      if (new Date(invitation.expires_at) < new Date()) {
        await supabase
          .from('team_invitations')
          .update({ status: 'expired' })
          .eq('id', invitation.id);
        throw new Error('Invitation has expired');
      }

      // Update invitation status
      await supabase
        .from('team_invitations')
        .update({ status: 'accepted' })
        .eq('id', invitation.id);

      // Add user to team
      await this.addTeamMember(
        invitation.team_id,
        user.id,
        invitation.role,
        invitation.invited_by
      );

      // Return team details
      return await this.getTeam(invitation.team_id);
    } catch (error) {
      console.error('Error accepting invitation:', error);
      throw error;
    }
  }

  // Get team invitations
  async getTeamInvitations(teamId: string): Promise<TeamInvitation[]> {
    try {
      const { data, error } = await supabase
        .from('team_invitations')
        .select('*')
        .eq('team_id', teamId)
        .eq('status', 'pending');

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching team invitations:', error);
      throw error;
    }
  }

  // Cancel invitation
  async cancelInvitation(invitationId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('team_invitations')
        .update({ status: 'cancelled' })
        .eq('id', invitationId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error cancelling invitation:', error);
      throw error;
    }
  }

  // Get team activity
  async getTeamActivity(teamId: string, limit: number = 50): Promise<TeamActivity[]> {
    try {
      const { data, error } = await supabase
        .from('team_activities')
        .select(`
          *,
          users:user_id (
            id,
            email,
            user_metadata
          )
        `)
        .eq('team_id', teamId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching team activity:', error);
      throw error;
    }
  }

  // Check user permissions
  async checkUserPermission(
    teamId: string,
    userId: string,
    permission: keyof TeamPermissions
  ): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('team_members')
        .select('role, permissions')
        .eq('team_id', teamId)
        .eq('user_id', userId)
        .eq('status', 'active')
        .single();

      if (error) throw error;

      if (!data) return false;

      // Owners have all permissions
      if (data.role === 'owner') return true;

      // Check specific permission
      return data.permissions?.[permission] || false;
    } catch (error) {
      console.error('Error checking user permission:', error);
      return false;
    }
  }

  // Get user role in team
  async getUserRole(teamId: string, userId: string): Promise<string | null> {
    try {
      const { data, error } = await supabase
        .from('team_members')
        .select('role')
        .eq('team_id', teamId)
        .eq('user_id', userId)
        .eq('status', 'active')
        .single();

      if (error) throw error;
      return data?.role || null;
    } catch (error) {
      console.error('Error fetching user role:', error);
      return null;
    }
  }

  // Private helper methods

  private getMaxMembersForTier(tier: string): number {
    const limits: { [key: string]: number } = {
      free: 5,
      starter: 10,
      professional: 50,
      enterprise: -1 // unlimited
    };
    return limits[tier] || 5;
  }

  private getDefaultPermissionsForRole(role: string): TeamPermissions {
    const permissions: { [key: string]: TeamPermissions } = {
      owner: {
        can_invite: true,
        can_remove_members: true,
        can_edit_content: true,
        can_delete_content: true,
        can_manage_settings: true,
        can_view_analytics: true,
        can_use_api: true
      },
      admin: {
        can_invite: true,
        can_remove_members: true,
        can_edit_content: true,
        can_delete_content: true,
        can_manage_settings: false,
        can_view_analytics: true,
        can_use_api: true
      },
      member: {
        can_invite: false,
        can_remove_members: false,
        can_edit_content: true,
        can_delete_content: false,
        can_manage_settings: false,
        can_view_analytics: true,
        can_use_api: false
      },
      viewer: {
        can_invite: false,
        can_remove_members: false,
        can_edit_content: false,
        can_delete_content: false,
        can_manage_settings: false,
        can_view_analytics: false,
        can_use_api: false
      }
    };
    return permissions[role] || permissions.viewer;
  }

  private generateInvitationToken(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let token = '';
    for (let i = 0; i < 32; i++) {
      token += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return token;
  }

  private async sendInvitationEmail(email: string, invitation: TeamInvitation): Promise<void> {
    // Implement email sending logic here
    // This would typically use a service like SendGrid or AWS SES
    console.log(`Sending invitation email to ${email}`, invitation);
  }

  private async logActivity(
    teamId: string,
    userId: string,
    action: string,
    resourceType?: string,
    resourceId?: string,
    metadata?: any
  ): Promise<void> {
    try {
      await supabase
        .from('team_activities')
        .insert({
          team_id: teamId,
          user_id: userId,
          action,
          resource_type: resourceType,
          resource_id: resourceId,
          metadata
        });
    } catch (error) {
      console.error('Error logging activity:', error);
    }
  }
}

// Export singleton instance
export const teamService = new TeamService();

// Export class for testing
export default TeamService;