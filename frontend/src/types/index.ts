export interface DynamicRole {
  id: string;
  role_name: string;
  description: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DynamicPermission {
  id: string;
  permission_name: string;
  permission_identifier: string;
  description: string;
  category: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
