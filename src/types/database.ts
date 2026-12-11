export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      account_entries: {
        Row: {
          actor_id: string | null
          amount_cents: number
          charge_id: string | null
          consortium_id: string
          created_at: string
          due_on: string | null
          effective_on: string
          id: string
          interest_from: string | null
          interest_to: string | null
          kind: string
          rate_bps: number | null
          reason: string
          request_key: string
          unit_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          amount_cents: number
          charge_id?: string | null
          consortium_id: string
          created_at?: string
          due_on?: string | null
          effective_on?: string
          id?: string
          interest_from?: string | null
          interest_to?: string | null
          kind: string
          rate_bps?: number | null
          reason: string
          request_key: string
          unit_id: string
        }
        Update: {
          actor_id?: string | null
          amount_cents?: number
          charge_id?: string | null
          consortium_id?: string
          created_at?: string
          due_on?: string | null
          effective_on?: string
          id?: string
          interest_from?: string | null
          interest_to?: string | null
          kind?: string
          rate_bps?: number | null
          reason?: string
          request_key?: string
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_entries_consortium_id_charge_id_fkey"
            columns: ["consortium_id", "charge_id"]
            isOneToOne: false
            referencedRelation: "unit_charges"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "account_entries_consortium_id_unit_id_fkey"
            columns: ["consortium_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      accounting_events: {
        Row: {
          action: string
          actor_id: string
          consortium_id: string
          created_at: string
          id: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          consortium_id: string
          created_at?: string
          id?: string
          reason: string
        }
        Update: {
          action?: string
          actor_id?: string
          consortium_id?: string
          created_at?: string
          id?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounting_events_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      accounting_periods: {
        Row: {
          approved_by: string | null
          consortium_id: string
          id: string
          month: string
          state: string
        }
        ComputedFields: never
        Insert: {
          approved_by?: string | null
          consortium_id: string
          id?: string
          month: string
          state?: string
        }
        Update: {
          approved_by?: string | null
          consortium_id?: string
          id?: string
          month?: string
          state?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounting_periods_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_operations: {
        Row: {
          consortium_id: string
          created_at: string
          error_code: string | null
          feature: string
          finished_at: string | null
          id: string
          latency_ms: number | null
          model: string
          organization_id: string
          provider: string
          reserved_micro_usd: number
          state: string
          usage: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          created_at?: string
          error_code?: string | null
          feature: string
          finished_at?: string | null
          id?: string
          latency_ms?: number | null
          model: string
          organization_id: string
          provider?: string
          reserved_micro_usd: number
          state?: string
          usage?: Json | null
          user_id: string
        }
        Update: {
          consortium_id?: string
          created_at?: string
          error_code?: string | null
          feature?: string
          finished_at?: string | null
          id?: string
          latency_ms?: number | null
          model?: string
          organization_id?: string
          provider?: string
          reserved_micro_usd?: number
          state?: string
          usage?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_operations_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_operations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_policies: {
        Row: {
          budget_micro_usd: number
          concurrency: number
          consortium_id: string
          enabled: boolean
          features: string[]
          monthly_requests: number
          per_user_minute: number
          plan: string
          reservation_micro_usd: number
        }
        ComputedFields: never
        Insert: {
          budget_micro_usd?: number
          concurrency?: number
          consortium_id: string
          enabled?: boolean
          features?: string[]
          monthly_requests?: number
          per_user_minute?: number
          plan?: string
          reservation_micro_usd?: number
        }
        Update: {
          budget_micro_usd?: number
          concurrency?: number
          consortium_id?: string
          enabled?: boolean
          features?: string[]
          monthly_requests?: number
          per_user_minute?: number
          plan?: string
          reservation_micro_usd?: number
        }
        Relationships: [
          {
            foreignKeyName: "ai_policies_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: true
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      announcement_receipts: {
        Row: {
          announcement_id: string
          consortium_id: string
          created_at: string
          id: string
          notify: boolean
          read_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          announcement_id: string
          consortium_id: string
          created_at?: string
          id?: string
          notify: boolean
          read_at?: string | null
          user_id: string
        }
        Update: {
          announcement_id?: string
          consortium_id?: string
          created_at?: string
          id?: string
          notify?: boolean
          read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcement_receipts_consortium_id_announcement_id_fkey"
            columns: ["consortium_id", "announcement_id"]
            isOneToOne: false
            referencedRelation: "announcements"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "announcement_receipts_consortium_id_user_id_fkey"
            columns: ["consortium_id", "user_id"]
            isOneToOne: false
            referencedRelation: "consortium_members"
            referencedColumns: ["consortium_id", "user_id"]
          },
        ]
      }
      announcements: {
        Row: {
          body: string
          building_id: string | null
          channels: string[]
          consortium_id: string
          created_at: string
          created_by: string
          id: string
          kind: string
          publish_at: string
          recipient_id: string | null
          roles: Database["public"]["Enums"]["app_role"][]
          state: string
          title: string
          unit_id: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          building_id?: string | null
          channels?: string[]
          consortium_id: string
          created_at?: string
          created_by: string
          id?: string
          kind: string
          publish_at: string
          recipient_id?: string | null
          roles?: Database["public"]["Enums"]["app_role"][]
          state?: string
          title: string
          unit_id?: string | null
        }
        Update: {
          body?: string
          building_id?: string | null
          channels?: string[]
          consortium_id?: string
          created_at?: string
          created_by?: string
          id?: string
          kind?: string
          publish_at?: string
          recipient_id?: string | null
          roles?: Database["public"]["Enums"]["app_role"][]
          state?: string
          title?: string
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "announcements_consortium_id_building_id_fkey"
            columns: ["consortium_id", "building_id"]
            isOneToOne: false
            referencedRelation: "buildings"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "announcements_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_consortium_id_recipient_id_fkey"
            columns: ["consortium_id", "recipient_id"]
            isOneToOne: false
            referencedRelation: "consortium_members"
            referencedColumns: ["consortium_id", "user_id"]
          },
          {
            foreignKeyName: "announcements_consortium_id_unit_id_fkey"
            columns: ["consortium_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      assemblies: {
        Row: {
          agenda: string
          consortium_id: string
          created_at: string
          id: string
          kind: string
          location: string
          majority_basis: string
          majority_percent: number
          quorum_percent: number
          roles: Database["public"]["Enums"]["app_role"][]
          rules_basis: string
          starts_at: string
          state: string
          strict_majority: boolean
          title: string
        }
        ComputedFields: never
        Insert: {
          agenda: string
          consortium_id: string
          created_at?: string
          id?: string
          kind: string
          location: string
          majority_basis: string
          majority_percent: number
          quorum_percent: number
          roles: Database["public"]["Enums"]["app_role"][]
          rules_basis: string
          starts_at: string
          state?: string
          strict_majority: boolean
          title: string
        }
        Update: {
          agenda?: string
          consortium_id?: string
          created_at?: string
          id?: string
          kind?: string
          location?: string
          majority_basis?: string
          majority_percent?: number
          quorum_percent?: number
          roles?: Database["public"]["Enums"]["app_role"][]
          rules_basis?: string
          starts_at?: string
          state?: string
          strict_majority?: boolean
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "assemblies_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      assembly_ballots: {
        Row: {
          assembly_id: string
          closed_at: string | null
          consortium_id: string
          created_at: string
          id: string
          majority_basis: string
          majority_percent: number
          present_weight: number
          question: string
          quorum_met: boolean
          result: Json | null
          roster: NonNullable<Json>
          state: string
          strict_majority: boolean
          total_weight: number
        }
        ComputedFields: never
        Insert: {
          assembly_id: string
          closed_at?: string | null
          consortium_id: string
          created_at?: string
          id?: string
          majority_basis: string
          majority_percent: number
          present_weight: number
          question: string
          quorum_met: boolean
          result?: Json | null
          roster: NonNullable<Json>
          state?: string
          strict_majority: boolean
          total_weight: number
        }
        Update: {
          assembly_id?: string
          closed_at?: string | null
          consortium_id?: string
          created_at?: string
          id?: string
          majority_basis?: string
          majority_percent?: number
          present_weight?: number
          question?: string
          quorum_met?: boolean
          result?: Json | null
          roster?: NonNullable<Json>
          state?: string
          strict_majority?: boolean
          total_weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "assembly_ballots_consortium_id_assembly_id_fkey"
            columns: ["consortium_id", "assembly_id"]
            isOneToOne: false
            referencedRelation: "assemblies"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      assembly_decisions: {
        Row: {
          assembly_id: string
          assignee_id: string | null
          consortium_id: string
          created_at: string
          description: string
          due_on: string | null
          evidence: string | null
          id: string
          state: string
        }
        ComputedFields: never
        Insert: {
          assembly_id: string
          assignee_id?: string | null
          consortium_id: string
          created_at?: string
          description: string
          due_on?: string | null
          evidence?: string | null
          id?: string
          state?: string
        }
        Update: {
          assembly_id?: string
          assignee_id?: string | null
          consortium_id?: string
          created_at?: string
          description?: string
          due_on?: string | null
          evidence?: string | null
          id?: string
          state?: string
        }
        Relationships: [
          {
            foreignKeyName: "assembly_decisions_consortium_id_assembly_id_fkey"
            columns: ["consortium_id", "assembly_id"]
            isOneToOne: false
            referencedRelation: "assemblies"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "assembly_decisions_consortium_id_assignee_id_fkey"
            columns: ["consortium_id", "assignee_id"]
            isOneToOne: false
            referencedRelation: "consortium_members"
            referencedColumns: ["consortium_id", "user_id"]
          },
        ]
      }
      assembly_electors: {
        Row: {
          assembly_id: string
          consortium_id: string
          created_at: string
          evidence: string
          id: string
          owner_id: string
          power_document_id: string | null
          power_version_id: string | null
          present: boolean
          unit_id: string
          voter_id: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          assembly_id: string
          consortium_id: string
          created_at?: string
          evidence: string
          id?: string
          owner_id: string
          power_document_id?: string | null
          power_version_id?: string | null
          present?: boolean
          unit_id: string
          voter_id: string
          weight: number
        }
        Update: {
          assembly_id?: string
          consortium_id?: string
          created_at?: string
          evidence?: string
          id?: string
          owner_id?: string
          power_document_id?: string | null
          power_version_id?: string | null
          present?: boolean
          unit_id?: string
          voter_id?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "assembly_electors_consortium_id_assembly_id_fkey"
            columns: ["consortium_id", "assembly_id"]
            isOneToOne: false
            referencedRelation: "assemblies"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "assembly_electors_consortium_id_owner_id_fkey"
            columns: ["consortium_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "consortium_members"
            referencedColumns: ["consortium_id", "user_id"]
          },
          {
            foreignKeyName: "assembly_electors_consortium_id_power_document_id_fkey"
            columns: ["consortium_id", "power_document_id"]
            isOneToOne: false
            referencedRelation: "book_documents"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "assembly_electors_consortium_id_unit_id_fkey"
            columns: ["consortium_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "assembly_electors_consortium_id_voter_id_fkey"
            columns: ["consortium_id", "voter_id"]
            isOneToOne: false
            referencedRelation: "consortium_members"
            referencedColumns: ["consortium_id", "user_id"]
          },
          {
            foreignKeyName: "elector_power_version"
            columns: ["consortium_id", "power_version_id"]
            isOneToOne: false
            referencedRelation: "book_versions"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      assets: {
        Row: {
          brand: string
          category: string
          consortium_id: string
          created_at: string
          id: string
          installed_on: string | null
          location: string
          model: string
          name: string
          next_review_on: string | null
          serial_number: string
          state: string
          supplier_id: string | null
          updated_at: string
          useful_life_months: number | null
          warranty_until: string | null
        }
        ComputedFields: never
        Insert: {
          brand?: string
          category: string
          consortium_id: string
          created_at?: string
          id: string
          installed_on?: string | null
          location: string
          model?: string
          name: string
          next_review_on?: string | null
          serial_number?: string
          state?: string
          supplier_id?: string | null
          updated_at?: string
          useful_life_months?: number | null
          warranty_until?: string | null
        }
        Update: {
          brand?: string
          category?: string
          consortium_id?: string
          created_at?: string
          id?: string
          installed_on?: string | null
          location?: string
          model?: string
          name?: string
          next_review_on?: string | null
          serial_number?: string
          state?: string
          supplier_id?: string | null
          updated_at?: string
          useful_life_months?: number | null
          warranty_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assets_consortium_id_id_fkey"
            columns: ["consortium_id", "id"]
            isOneToOne: false
            referencedRelation: "book_references"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "assets_consortium_id_supplier_id_fkey"
            columns: ["consortium_id", "supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          organization_id: string | null
          resource_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          organization_id?: string | null
          resource_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          organization_id?: string | null
          resource_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_rules: {
        Row: {
          advance_days: number
          consortium_id: string
          created_by: string
          enabled: boolean
          every_days: number
          hour: number
          id: string
          kind: string
          last_at: string | null
          next_at: string
          timezone: string
        }
        ComputedFields: never
        Insert: {
          advance_days: number
          consortium_id: string
          created_by: string
          enabled?: boolean
          every_days: number
          hour: number
          id?: string
          kind: string
          last_at?: string | null
          next_at: string
          timezone?: string
        }
        Update: {
          advance_days?: number
          consortium_id?: string
          created_by?: string
          enabled?: boolean
          every_days?: number
          hour?: number
          id?: string
          kind?: string
          last_at?: string | null
          next_at?: string
          timezone?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_rules_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_runs: {
        Row: {
          attempts: number
          consortium_id: string
          error_code: string | null
          finished_at: string | null
          id: string
          next_attempt_at: string
          result: Json | null
          rule_id: string
          scheduled_at: string
          state: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          consortium_id: string
          error_code?: string | null
          finished_at?: string | null
          id?: string
          next_attempt_at?: string
          result?: Json | null
          rule_id: string
          scheduled_at: string
          state?: string
        }
        Update: {
          attempts?: number
          consortium_id?: string
          error_code?: string | null
          finished_at?: string | null
          id?: string
          next_attempt_at?: string
          result?: Json | null
          rule_id?: string
          scheduled_at?: string
          state?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_runs_consortium_id_rule_id_fkey"
            columns: ["consortium_id", "rule_id"]
            isOneToOne: false
            referencedRelation: "automation_rules"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      bill_approvals: {
        Row: {
          bill_id: string
          consortium_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bill_id: string
          consortium_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          bill_id?: string
          consortium_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bill_approvals_consortium_id_bill_id_fkey"
            columns: ["consortium_id", "bill_id"]
            isOneToOne: false
            referencedRelation: "supplier_bills"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      billing_groups: {
        Row: {
          consortium_id: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          id?: string
          name: string
        }
        Update: {
          consortium_id?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_groups_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      book_documents: {
        Row: {
          category: string
          consortium_id: string
          created_at: string
          expires_on: string | null
          folder: string
          id: string
          reference_id: string | null
          tags: string[]
          title: string
          unit_id: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          consortium_id: string
          created_at?: string
          expires_on?: string | null
          folder?: string
          id?: string
          reference_id?: string | null
          tags?: string[]
          title: string
          unit_id?: string | null
        }
        Update: {
          category?: string
          consortium_id?: string
          created_at?: string
          expires_on?: string | null
          folder?: string
          id?: string
          reference_id?: string | null
          tags?: string[]
          title?: string
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "book_documents_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "book_documents_consortium_id_reference_id_fkey"
            columns: ["consortium_id", "reference_id"]
            isOneToOne: false
            referencedRelation: "book_references"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "book_documents_consortium_id_unit_id_fkey"
            columns: ["consortium_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      book_events: {
        Row: {
          action: string
          actor_id: string | null
          consortium_id: string
          created_at: string
          document_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          consortium_id: string
          created_at?: string
          document_id: string
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          consortium_id?: string
          created_at?: string
          document_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "book_events_consortium_id_document_id_fkey"
            columns: ["consortium_id", "document_id"]
            isOneToOne: false
            referencedRelation: "book_documents"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      book_markers: {
        Row: {
          consortium_id: string
          floor_label: string | null
          id: string
          kind: string
          label: string
          page: number
          reference_id: string | null
          unit_id: string | null
          version_id: string
          x: number
          y: number
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          floor_label?: string | null
          id?: string
          kind: string
          label: string
          page: number
          reference_id?: string | null
          unit_id?: string | null
          version_id: string
          x: number
          y: number
        }
        Update: {
          consortium_id?: string
          floor_label?: string | null
          id?: string
          kind?: string
          label?: string
          page?: number
          reference_id?: string | null
          unit_id?: string | null
          version_id?: string
          x?: number
          y?: number
        }
        Relationships: [
          {
            foreignKeyName: "book_markers_consortium_id_reference_id_fkey"
            columns: ["consortium_id", "reference_id"]
            isOneToOne: false
            referencedRelation: "book_references"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "book_markers_consortium_id_unit_id_fkey"
            columns: ["consortium_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "book_markers_consortium_id_version_id_fkey"
            columns: ["consortium_id", "version_id"]
            isOneToOne: false
            referencedRelation: "book_versions"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      book_permissions: {
        Row: {
          consortium_id: string
          document_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          document_id: string
          user_id: string
        }
        Update: {
          consortium_id?: string
          document_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "book_permissions_consortium_id_document_id_fkey"
            columns: ["consortium_id", "document_id"]
            isOneToOne: false
            referencedRelation: "book_documents"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "book_permissions_consortium_id_user_id_fkey"
            columns: ["consortium_id", "user_id"]
            isOneToOne: false
            referencedRelation: "consortium_members"
            referencedColumns: ["consortium_id", "user_id"]
          },
        ]
      }
      book_references: {
        Row: {
          consortium_id: string
          details: string | null
          id: string
          kind: string
          name: string
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          details?: string | null
          id?: string
          kind: string
          name: string
        }
        Update: {
          consortium_id?: string
          details?: string | null
          id?: string
          kind?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "book_references_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      book_versions: {
        Row: {
          consortium_id: string
          created_at: string
          document_id: string
          file_name: string
          id: string
          mime: string
          path: string
          size_bytes: number
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          created_at?: string
          document_id: string
          file_name: string
          id?: string
          mime: string
          path: string
          size_bytes: number
        }
        Update: {
          consortium_id?: string
          created_at?: string
          document_id?: string
          file_name?: string
          id?: string
          mime?: string
          path?: string
          size_bytes?: number
        }
        Relationships: [
          {
            foreignKeyName: "book_versions_consortium_id_document_id_fkey"
            columns: ["consortium_id", "document_id"]
            isOneToOne: false
            referencedRelation: "book_documents"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      budget_items: {
        Row: {
          amount_cents: number
          budget_id: string
          category_id: string
          component: string
          concept: string
          consortium_id: string
          document_id: string | null
          expense_date: string
          fixed: boolean
          habitual: boolean
          id: string
          ordinary: boolean
          periodicity: string
          responsibility: string
          rule: NonNullable<Json>
          scope: string
          supplier_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          budget_id: string
          category_id: string
          component?: string
          concept: string
          consortium_id: string
          document_id?: string | null
          expense_date: string
          fixed?: boolean
          habitual?: boolean
          id?: string
          ordinary?: boolean
          periodicity: string
          responsibility: string
          rule: NonNullable<Json>
          scope?: string
          supplier_id?: string | null
        }
        Update: {
          amount_cents?: number
          budget_id?: string
          category_id?: string
          component?: string
          concept?: string
          consortium_id?: string
          document_id?: string | null
          expense_date?: string
          fixed?: boolean
          habitual?: boolean
          id?: string
          ordinary?: boolean
          periodicity?: string
          responsibility?: string
          rule?: NonNullable<Json>
          scope?: string
          supplier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "budget_items_consortium_id_budget_id_fkey"
            columns: ["consortium_id", "budget_id"]
            isOneToOne: false
            referencedRelation: "budgets"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "budget_items_consortium_id_category_id_fkey"
            columns: ["consortium_id", "category_id"]
            isOneToOne: false
            referencedRelation: "expense_categories"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "budget_items_consortium_id_document_id_fkey"
            columns: ["consortium_id", "document_id"]
            isOneToOne: false
            referencedRelation: "book_documents"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "budget_items_consortium_id_supplier_id_fkey"
            columns: ["consortium_id", "supplier_id"]
            isOneToOne: false
            referencedRelation: "book_references"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      budgets: {
        Row: {
          basis: string
          consortium_id: string
          created_at: string
          id: string
          months: number
          name: string
          starts_on: string
          status: string
        }
        ComputedFields: never
        Insert: {
          basis?: string
          consortium_id: string
          created_at?: string
          id?: string
          months: number
          name: string
          starts_on: string
          status?: string
        }
        Update: {
          basis?: string
          consortium_id?: string
          created_at?: string
          id?: string
          months?: number
          name?: string
          starts_on?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "budgets_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      buildings: {
        Row: {
          archived_at: string | null
          consortium_id: string
          id: string
          kind: string
          name: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          consortium_id: string
          id?: string
          kind: string
          name: string
        }
        Update: {
          archived_at?: string | null
          consortium_id?: string
          id?: string
          kind?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "buildings_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      chart_of_accounts: {
        Row: {
          code: string
          consortium_id: string
          id: string
          kind: string
          name: string
        }
        ComputedFields: never
        Insert: {
          code: string
          consortium_id: string
          id?: string
          kind: string
          name: string
        }
        Update: {
          code?: string
          consortium_id?: string
          id?: string
          kind?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "chart_of_accounts_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      common_areas: {
        Row: {
          active: boolean
          approval_required: boolean
          cancellation_hours: number
          capacity: number
          category: string
          close_hour: number
          consortium_id: string
          created_at: string
          deposit_cents: number
          description: string
          id: string
          max_minutes: number
          name: string
          open_hour: number
          price_cents: number
          restrictions: string
          rules: string
          version: string
          weekdays: number[]
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          approval_required: boolean
          cancellation_hours: number
          capacity: number
          category: string
          close_hour: number
          consortium_id: string
          created_at?: string
          deposit_cents: number
          description: string
          id?: string
          max_minutes: number
          name: string
          open_hour: number
          price_cents: number
          restrictions: string
          rules: string
          version?: string
          weekdays: number[]
        }
        Update: {
          active?: boolean
          approval_required?: boolean
          cancellation_hours?: number
          capacity?: number
          category?: string
          close_hour?: number
          consortium_id?: string
          created_at?: string
          deposit_cents?: number
          description?: string
          id?: string
          max_minutes?: number
          name?: string
          open_hour?: number
          price_cents?: number
          restrictions?: string
          rules?: string
          version?: string
          weekdays?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "common_areas_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      community_calendar_events: {
        Row: {
          consortium_id: string
          created_at: string
          description: string
          ends_at: string | null
          id: string
          starts_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          created_at?: string
          description: string
          ends_at?: string | null
          id?: string
          starts_at: string
          title: string
        }
        Update: {
          consortium_id?: string
          created_at?: string
          description?: string
          ends_at?: string | null
          id?: string
          starts_at?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_calendar_events_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      community_deliveries: {
        Row: {
          announcement_id: string
          attempts: number
          channel: string
          claim_id: string | null
          consortium_id: string
          created_at: string
          id: string
          last_error: string | null
          next_attempt_at: string
          provider_id: string | null
          state: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          announcement_id: string
          attempts?: number
          channel: string
          claim_id?: string | null
          consortium_id: string
          created_at?: string
          id?: string
          last_error?: string | null
          next_attempt_at?: string
          provider_id?: string | null
          state?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          announcement_id?: string
          attempts?: number
          channel?: string
          claim_id?: string | null
          consortium_id?: string
          created_at?: string
          id?: string
          last_error?: string | null
          next_attempt_at?: string
          provider_id?: string | null
          state?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_deliveries_consortium_id_announcement_id_fkey"
            columns: ["consortium_id", "announcement_id"]
            isOneToOne: false
            referencedRelation: "announcements"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "community_deliveries_consortium_id_user_id_fkey"
            columns: ["consortium_id", "user_id"]
            isOneToOne: false
            referencedRelation: "consortium_members"
            referencedColumns: ["consortium_id", "user_id"]
          },
        ]
      }
      community_events: {
        Row: {
          actor_id: string | null
          consortium_id: string
          created_at: string
          details: NonNullable<Json>
          id: string
          kind: string
          resource_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          consortium_id: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          kind: string
          resource_id: string
        }
        Update: {
          actor_id?: string | null
          consortium_id?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          kind?: string
          resource_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_events_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      community_files: {
        Row: {
          announcement_id: string | null
          area_id: string | null
          assembly_id: string | null
          consortium_id: string
          created_at: string
          id: string
          mime: string
          name: string
          path: string
        }
        ComputedFields: never
        Insert: {
          announcement_id?: string | null
          area_id?: string | null
          assembly_id?: string | null
          consortium_id: string
          created_at?: string
          id: string
          mime: string
          name: string
          path: string
        }
        Update: {
          announcement_id?: string | null
          area_id?: string | null
          assembly_id?: string | null
          consortium_id?: string
          created_at?: string
          id?: string
          mime?: string
          name?: string
          path?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_files_consortium_id_announcement_id_fkey"
            columns: ["consortium_id", "announcement_id"]
            isOneToOne: false
            referencedRelation: "announcements"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "community_files_consortium_id_area_id_fkey"
            columns: ["consortium_id", "area_id"]
            isOneToOne: false
            referencedRelation: "common_areas"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "community_files_consortium_id_assembly_id_fkey"
            columns: ["consortium_id", "assembly_id"]
            isOneToOne: false
            referencedRelation: "assemblies"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "community_files_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      community_preferences: {
        Row: {
          consent_text: string
          consortium_id: string
          email: boolean
          id: string
          internal: boolean
          push: boolean
          subscription: Json | null
          updated_at: string
          user_id: string
          whatsapp: boolean
        }
        ComputedFields: never
        Insert: {
          consent_text: string
          consortium_id: string
          email?: boolean
          id?: string
          internal?: boolean
          push?: boolean
          subscription?: Json | null
          updated_at?: string
          user_id: string
          whatsapp?: boolean
        }
        Update: {
          consent_text?: string
          consortium_id?: string
          email?: boolean
          id?: string
          internal?: boolean
          push?: boolean
          subscription?: Json | null
          updated_at?: string
          user_id?: string
          whatsapp?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "community_preferences_consortium_id_user_id_fkey"
            columns: ["consortium_id", "user_id"]
            isOneToOne: true
            referencedRelation: "consortium_members"
            referencedColumns: ["consortium_id", "user_id"]
          },
        ]
      }
      consortium_details: {
        Row: {
          address: string | null
          administration_email: string | null
          administration_phone: string | null
          bylaws: string | null
          cadastral_code: string | null
          closing_day: number | null
          closing_month: number | null
          consortium_id: string
          construction_year: number | null
          cuit: string | null
          department: string | null
          emergency_contacts: string | null
          insurance: string | null
          latitude: number | null
          locality: string | null
          longitude: number | null
          postal_code: string | null
          province: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          administration_email?: string | null
          administration_phone?: string | null
          bylaws?: string | null
          cadastral_code?: string | null
          closing_day?: number | null
          closing_month?: number | null
          consortium_id: string
          construction_year?: number | null
          cuit?: string | null
          department?: string | null
          emergency_contacts?: string | null
          insurance?: string | null
          latitude?: number | null
          locality?: string | null
          longitude?: number | null
          postal_code?: string | null
          province?: string | null
        }
        Update: {
          address?: string | null
          administration_email?: string | null
          administration_phone?: string | null
          bylaws?: string | null
          cadastral_code?: string | null
          closing_day?: number | null
          closing_month?: number | null
          consortium_id?: string
          construction_year?: number | null
          cuit?: string | null
          department?: string | null
          emergency_contacts?: string | null
          insurance?: string | null
          latitude?: number | null
          locality?: string | null
          longitude?: number | null
          postal_code?: string | null
          province?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consortium_details_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: true
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      consortium_members: {
        Row: {
          consortium_id: string
          created_at: string
          id: string
          organization_id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          created_at?: string
          id?: string
          organization_id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          consortium_id?: string
          created_at?: string
          id?: string
          organization_id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "consortium_members_organization_id_consortium_id_fkey"
            columns: ["organization_id", "consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "consortium_members_organization_id_user_id_fkey"
            columns: ["organization_id", "user_id"]
            isOneToOne: false
            referencedRelation: "organization_members"
            referencedColumns: ["organization_id", "user_id"]
          },
        ]
      }
      consortiums: {
        Row: {
          archived_at: string | null
          created_at: string
          id: string
          name: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          id?: string
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          id?: string
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consortiums_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      copilot_turns: {
        Row: {
          answer: Json | null
          audience_role: Database["public"]["Enums"]["app_role"]
          consortium_id: string
          conversation_id: string
          created_at: string
          document_ids: string[]
          id: string
          question: string
          state: string
          usage: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answer?: Json | null
          audience_role: Database["public"]["Enums"]["app_role"]
          consortium_id: string
          conversation_id: string
          created_at?: string
          document_ids?: string[]
          id?: string
          question: string
          state?: string
          usage?: Json | null
          user_id: string
        }
        Update: {
          answer?: Json | null
          audience_role?: Database["public"]["Enums"]["app_role"]
          consortium_id?: string
          conversation_id?: string
          created_at?: string
          document_ids?: string[]
          id?: string
          question?: string
          state?: string
          usage?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "copilot_turns_consortium_id_user_id_fkey"
            columns: ["consortium_id", "user_id"]
            isOneToOne: false
            referencedRelation: "consortium_members"
            referencedColumns: ["consortium_id", "user_id"]
          },
        ]
      }
      document_chunks: {
        Row: {
          consortium_id: string
          content: string
          embedding: string
          hash: string
          id: string
          model: string
          page: number | null
          position: number
          search: unknown
          section: string | null
          source_id: string
          version_id: string
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          content: string
          embedding: string
          hash: string
          id?: string
          model: string
          page?: number | null
          position: number
          search?: never
          section?: string | null
          source_id: string
          version_id: string
        }
        Update: {
          consortium_id?: string
          content?: string
          embedding?: string
          hash?: string
          id?: string
          model?: string
          page?: number | null
          position?: number
          search?: never
          section?: string | null
          source_id?: string
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_chunks_consortium_id_source_id_fkey"
            columns: ["consortium_id", "source_id"]
            isOneToOne: false
            referencedRelation: "knowledge_sources"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "document_chunks_consortium_id_version_id_fkey"
            columns: ["consortium_id", "version_id"]
            isOneToOne: false
            referencedRelation: "book_versions"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      document_extractions: {
        Row: {
          approved_data: Json | null
          checks: Json | null
          consortium_id: string
          created_at: string
          created_by: string
          error: string | null
          file_hash: string
          finished_at: string | null
          id: string
          kind: string
          result: Json | null
          schema_key: string
          state: string
          usage: Json | null
          version_id: string
        }
        ComputedFields: never
        Insert: {
          approved_data?: Json | null
          checks?: Json | null
          consortium_id: string
          created_at?: string
          created_by: string
          error?: string | null
          file_hash: string
          finished_at?: string | null
          id?: string
          kind: string
          result?: Json | null
          schema_key: string
          state?: string
          usage?: Json | null
          version_id: string
        }
        Update: {
          approved_data?: Json | null
          checks?: Json | null
          consortium_id?: string
          created_at?: string
          created_by?: string
          error?: string | null
          file_hash?: string
          finished_at?: string | null
          id?: string
          kind?: string
          result?: Json | null
          schema_key?: string
          state?: string
          usage?: Json | null
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_extractions_consortium_id_version_id_fkey"
            columns: ["consortium_id", "version_id"]
            isOneToOne: false
            referencedRelation: "book_versions"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      expense_categories: {
        Row: {
          consortium_id: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          id?: string
          name: string
        }
        Update: {
          consortium_id?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_categories_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount_cents: number
          category_id: string
          component: string
          concept: string
          consortium_id: string
          document_id: string | null
          expense_date: string
          fixed: boolean
          habitual: boolean
          id: string
          ordinary: boolean
          responsibility: string
          rule: NonNullable<Json>
          scope: string
          supplier_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          category_id: string
          component: string
          concept: string
          consortium_id: string
          document_id?: string | null
          expense_date: string
          fixed: boolean
          habitual: boolean
          id?: string
          ordinary: boolean
          responsibility: string
          rule: NonNullable<Json>
          scope: string
          supplier_id?: string | null
        }
        Update: {
          amount_cents?: number
          category_id?: string
          component?: string
          concept?: string
          consortium_id?: string
          document_id?: string | null
          expense_date?: string
          fixed?: boolean
          habitual?: boolean
          id?: string
          ordinary?: boolean
          responsibility?: string
          rule?: NonNullable<Json>
          scope?: string
          supplier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expenses_consortium_id_category_id_fkey"
            columns: ["consortium_id", "category_id"]
            isOneToOne: false
            referencedRelation: "expense_categories"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "expenses_consortium_id_document_id_fkey"
            columns: ["consortium_id", "document_id"]
            isOneToOne: false
            referencedRelation: "book_documents"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "expenses_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_consortium_id_supplier_id_fkey"
            columns: ["consortium_id", "supplier_id"]
            isOneToOne: false
            referencedRelation: "book_references"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      external_payments: {
        Row: {
          actor_id: string
          amount_cents: number
          charge_id: string
          consortium_id: string
          created_at: string
          entry_id: string
          id: string
          reference: string
          unit_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          amount_cents: number
          charge_id: string
          consortium_id: string
          created_at?: string
          entry_id: string
          id: string
          reference: string
          unit_id: string
        }
        Update: {
          actor_id?: string
          amount_cents?: number
          charge_id?: string
          consortium_id?: string
          created_at?: string
          entry_id?: string
          id?: string
          reference?: string
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "external_payments_consortium_id_charge_id_fkey"
            columns: ["consortium_id", "charge_id"]
            isOneToOne: false
            referencedRelation: "unit_charges"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "external_payments_consortium_id_unit_id_fkey"
            columns: ["consortium_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "external_payments_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: true
            referencedRelation: "account_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_events: {
        Row: {
          action: string
          actor_id: string | null
          consortium_id: string
          created_at: string
          id: string
          resource_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          consortium_id: string
          created_at?: string
          id?: string
          resource_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          consortium_id?: string
          created_at?: string
          id?: string
          resource_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "finance_events_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_notices: {
        Row: {
          consortium_id: string
          created_at: string
          id: string
          message: string
          settlement_id: string
          unit_id: string
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          created_at?: string
          id?: string
          message: string
          settlement_id: string
          unit_id: string
        }
        Update: {
          consortium_id?: string
          created_at?: string
          id?: string
          message?: string
          settlement_id?: string
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "finance_notices_consortium_id_settlement_id_fkey"
            columns: ["consortium_id", "settlement_id"]
            isOneToOne: false
            referencedRelation: "settlements"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "finance_notices_consortium_id_unit_id_fkey"
            columns: ["consortium_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      floors: {
        Row: {
          archived_at: string | null
          building_id: string
          consortium_id: string
          id: string
          level: number
          name: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          building_id: string
          consortium_id: string
          id?: string
          level: number
          name: string
        }
        Update: {
          archived_at?: string | null
          building_id?: string
          consortium_id?: string
          id?: string
          level?: number
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "floors_consortium_id_building_id_fkey"
            columns: ["consortium_id", "building_id"]
            isOneToOne: false
            referencedRelation: "buildings"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      indexing_jobs: {
        Row: {
          attempts: number
          consortium_id: string
          created_at: string
          error: string | null
          finished_at: string | null
          id: string
          lease_until: string | null
          source_id: string
          state: string
          token: string | null
          usage: Json | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          consortium_id: string
          created_at?: string
          error?: string | null
          finished_at?: string | null
          id?: string
          lease_until?: string | null
          source_id: string
          state?: string
          token?: string | null
          usage?: Json | null
        }
        Update: {
          attempts?: number
          consortium_id?: string
          created_at?: string
          error?: string | null
          finished_at?: string | null
          id?: string
          lease_until?: string | null
          source_id?: string
          state?: string
          token?: string | null
          usage?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "indexing_jobs_consortium_id_source_id_fkey"
            columns: ["consortium_id", "source_id"]
            isOneToOne: false
            referencedRelation: "knowledge_sources"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      invitations: {
        Row: {
          accepted_at: string | null
          consortium_id: string
          created_at: string
          created_by: string
          email: string
          expires_at: string
          id: string
          organization_id: string
          resident_id: string | null
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          consortium_id: string
          created_at?: string
          created_by?: string
          email: string
          expires_at?: string
          id?: string
          organization_id: string
          resident_id?: string | null
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          accepted_at?: string | null
          consortium_id?: string
          created_at?: string
          created_by?: string
          email?: string
          expires_at?: string
          id?: string
          organization_id?: string
          resident_id?: string | null
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: [
          {
            foreignKeyName: "invitations_consortium_id_resident_id_fkey"
            columns: ["consortium_id", "resident_id"]
            isOneToOne: false
            referencedRelation: "residents"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "invitations_organization_id_consortium_id_fkey"
            columns: ["organization_id", "consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      journal_entries: {
        Row: {
          actor_id: string
          consortium_id: string
          created_at: string
          effective_on: string
          id: string
          memo: string
          reversal_of: string | null
          source_key: string
          source_payload: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          consortium_id: string
          created_at?: string
          effective_on: string
          id?: string
          memo: string
          reversal_of?: string | null
          source_key: string
          source_payload: NonNullable<Json>
        }
        Update: {
          actor_id?: string
          consortium_id?: string
          created_at?: string
          effective_on?: string
          id?: string
          memo?: string
          reversal_of?: string | null
          source_key?: string
          source_payload?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "journal_entries_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journal_entries_consortium_id_reversal_of_fkey"
            columns: ["consortium_id", "reversal_of"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      journal_lines: {
        Row: {
          account_id: string
          consortium_id: string
          credit_cents: number
          debit_cents: number
          entry_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          consortium_id: string
          credit_cents?: number
          debit_cents?: number
          entry_id: string
          id?: string
        }
        Update: {
          account_id?: string
          consortium_id?: string
          credit_cents?: number
          debit_cents?: number
          entry_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "journal_lines_consortium_id_account_id_fkey"
            columns: ["consortium_id", "account_id"]
            isOneToOne: false
            referencedRelation: "chart_of_accounts"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "journal_lines_consortium_id_entry_id_fkey"
            columns: ["consortium_id", "entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      knowledge_sources: {
        Row: {
          chunk_size: number
          classification: string
          consortium_id: string
          created_by: string
          dimensions: number
          document_id: string
          enabled: boolean
          id: string
          model: string
          overlap: number
          state: string
          updated_at: string
          version_id: string
        }
        ComputedFields: never
        Insert: {
          chunk_size: number
          classification: string
          consortium_id: string
          created_by: string
          dimensions?: number
          document_id: string
          enabled?: boolean
          id?: string
          model: string
          overlap: number
          state?: string
          updated_at?: string
          version_id: string
        }
        Update: {
          chunk_size?: number
          classification?: string
          consortium_id?: string
          created_by?: string
          dimensions?: number
          document_id?: string
          enabled?: boolean
          id?: string
          model?: string
          overlap?: number
          state?: string
          updated_at?: string
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_sources_consortium_id_document_id_fkey"
            columns: ["consortium_id", "document_id"]
            isOneToOne: true
            referencedRelation: "book_documents"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "knowledge_sources_consortium_id_version_id_fkey"
            columns: ["consortium_id", "version_id"]
            isOneToOne: false
            referencedRelation: "book_versions"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      lease_contracts: {
        Row: {
          consortium_id: string
          ends_on: string
          id: string
          landlord_id: string
          occupancy_id: string
          reference: string | null
          starts_on: string
          unit_id: string
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          ends_on: string
          id?: string
          landlord_id: string
          occupancy_id: string
          reference?: string | null
          starts_on: string
          unit_id: string
        }
        Update: {
          consortium_id?: string
          ends_on?: string
          id?: string
          landlord_id?: string
          occupancy_id?: string
          reference?: string | null
          starts_on?: string
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lease_contracts_consortium_id_landlord_id_fkey"
            columns: ["consortium_id", "landlord_id"]
            isOneToOne: false
            referencedRelation: "residents"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "lease_contracts_consortium_id_unit_id_occupancy_id_fkey"
            columns: ["consortium_id", "unit_id", "occupancy_id"]
            isOneToOne: false
            referencedRelation: "occupancies"
            referencedColumns: ["consortium_id", "unit_id", "id"]
          },
        ]
      }
      maintenance_comments: {
        Row: {
          author_id: string
          body: string
          consortium_id: string
          created_at: string
          id: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          consortium_id: string
          created_at?: string
          id?: string
          ticket_id: string
        }
        Update: {
          author_id?: string
          body?: string
          consortium_id?: string
          created_at?: string
          id?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_comments_consortium_id_ticket_id_fkey"
            columns: ["consortium_id", "ticket_id"]
            isOneToOne: false
            referencedRelation: "maintenance_tickets"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      maintenance_plans: {
        Row: {
          active: boolean
          asset_id: string
          assignee_id: string
          certificate_required: boolean
          checklist: NonNullable<Json>
          consortium_id: string
          created_at: string
          estimated_cents: number
          id: string
          interval_days: number
          next_due_on: string
          procedure: string
          reminder_days: number
          title: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          asset_id: string
          assignee_id: string
          certificate_required?: boolean
          checklist: NonNullable<Json>
          consortium_id: string
          created_at?: string
          estimated_cents: number
          id?: string
          interval_days: number
          next_due_on: string
          procedure: string
          reminder_days: number
          title: string
        }
        Update: {
          active?: boolean
          asset_id?: string
          assignee_id?: string
          certificate_required?: boolean
          checklist?: NonNullable<Json>
          consortium_id?: string
          created_at?: string
          estimated_cents?: number
          id?: string
          interval_days?: number
          next_due_on?: string
          procedure?: string
          reminder_days?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_plans_consortium_id_asset_id_fkey"
            columns: ["consortium_id", "asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "maintenance_plans_consortium_id_assignee_id_fkey"
            columns: ["consortium_id", "assignee_id"]
            isOneToOne: false
            referencedRelation: "consortium_members"
            referencedColumns: ["consortium_id", "user_id"]
          },
        ]
      }
      maintenance_runs: {
        Row: {
          certificate_version_id: string | null
          checks: Json | null
          completed_at: string | null
          completed_by: string | null
          consortium_id: string
          created_at: string
          id: string
          notes: string | null
          plan_id: string
          scheduled_on: string
        }
        ComputedFields: never
        Insert: {
          certificate_version_id?: string | null
          checks?: Json | null
          completed_at?: string | null
          completed_by?: string | null
          consortium_id: string
          created_at?: string
          id?: string
          notes?: string | null
          plan_id: string
          scheduled_on: string
        }
        Update: {
          certificate_version_id?: string | null
          checks?: Json | null
          completed_at?: string | null
          completed_by?: string | null
          consortium_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          plan_id?: string
          scheduled_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_runs_consortium_id_certificate_version_id_fkey"
            columns: ["consortium_id", "certificate_version_id"]
            isOneToOne: false
            referencedRelation: "book_versions"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "maintenance_runs_consortium_id_plan_id_fkey"
            columns: ["consortium_id", "plan_id"]
            isOneToOne: false
            referencedRelation: "maintenance_plans"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      maintenance_tickets: {
        Row: {
          asset_id: string | null
          assignee_id: string | null
          category: string
          consortium_id: string
          created_at: string
          description: string
          id: string
          location: string
          priority: string
          reporter_id: string
          resident_confirmed_at: string | null
          resolution: string | null
          resolved_at: string | null
          scheduled_on: string | null
          state: string
          supplier_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asset_id?: string | null
          assignee_id?: string | null
          category: string
          consortium_id: string
          created_at?: string
          description: string
          id?: string
          location: string
          priority: string
          reporter_id: string
          resident_confirmed_at?: string | null
          resolution?: string | null
          resolved_at?: string | null
          scheduled_on?: string | null
          state?: string
          supplier_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          asset_id?: string | null
          assignee_id?: string | null
          category?: string
          consortium_id?: string
          created_at?: string
          description?: string
          id?: string
          location?: string
          priority?: string
          reporter_id?: string
          resident_confirmed_at?: string | null
          resolution?: string | null
          resolved_at?: string | null
          scheduled_on?: string | null
          state?: string
          supplier_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_tickets_consortium_id_asset_id_fkey"
            columns: ["consortium_id", "asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "maintenance_tickets_consortium_id_assignee_id_fkey"
            columns: ["consortium_id", "assignee_id"]
            isOneToOne: false
            referencedRelation: "consortium_members"
            referencedColumns: ["consortium_id", "user_id"]
          },
          {
            foreignKeyName: "maintenance_tickets_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_tickets_consortium_id_supplier_id_fkey"
            columns: ["consortium_id", "supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      maintenance_work_details: {
        Row: {
          bill_id: string | null
          consortium_id: string
          created_at: string
          ends_on: string | null
          hours: number
          id: string
          materials: string
          notes: string
          starts_on: string | null
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          bill_id?: string | null
          consortium_id: string
          created_at?: string
          ends_on?: string | null
          hours?: number
          id: string
          materials?: string
          notes?: string
          starts_on?: string | null
          ticket_id: string
        }
        Update: {
          bill_id?: string | null
          consortium_id?: string
          created_at?: string
          ends_on?: string | null
          hours?: number
          id?: string
          materials?: string
          notes?: string
          starts_on?: string | null
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_work_details_consortium_id_bill_id_fkey"
            columns: ["consortium_id", "bill_id"]
            isOneToOne: false
            referencedRelation: "supplier_bills"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "maintenance_work_details_consortium_id_id_fkey"
            columns: ["consortium_id", "id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "maintenance_work_details_consortium_id_ticket_id_fkey"
            columns: ["consortium_id", "ticket_id"]
            isOneToOne: false
            referencedRelation: "maintenance_tickets"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      message_templates: {
        Row: {
          body: string
          consortium_id: string
          created_at: string
          id: string
          kind: string
          name: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body: string
          consortium_id: string
          created_at?: string
          id?: string
          kind: string
          name: string
          title: string
        }
        Update: {
          body?: string
          consortium_id?: string
          created_at?: string
          id?: string
          kind?: string
          name?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_templates_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      occupancies: {
        Row: {
          consortium_id: string
          ends_on: string | null
          id: string
          kind: string
          resident_id: string
          starts_on: string
          unit_id: string
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          ends_on?: string | null
          id?: string
          kind: string
          resident_id: string
          starts_on: string
          unit_id: string
        }
        Update: {
          consortium_id?: string
          ends_on?: string | null
          id?: string
          kind?: string
          resident_id?: string
          starts_on?: string
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "occupancies_consortium_id_resident_id_fkey"
            columns: ["consortium_id", "resident_id"]
            isOneToOne: false
            referencedRelation: "residents"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "occupancies_consortium_id_unit_id_fkey"
            columns: ["consortium_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      operation_events: {
        Row: {
          action: string
          actor_id: string | null
          after_data: Json | null
          before_data: Json | null
          consortium_id: string
          created_at: string
          id: string
          resource_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          after_data?: Json | null
          before_data?: Json | null
          consortium_id: string
          created_at?: string
          id?: string
          resource_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          after_data?: Json | null
          before_data?: Json | null
          consortium_id?: string
          created_at?: string
          id?: string
          resource_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "operation_events_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      operation_files: {
        Row: {
          asset_id: string | null
          consortium_id: string
          created_at: string
          id: string
          mime: string
          name: string
          path: string
          phase: string
          ticket_id: string | null
        }
        ComputedFields: never
        Insert: {
          asset_id?: string | null
          consortium_id: string
          created_at?: string
          id: string
          mime: string
          name: string
          path: string
          phase: string
          ticket_id?: string | null
        }
        Update: {
          asset_id?: string | null
          consortium_id?: string
          created_at?: string
          id?: string
          mime?: string
          name?: string
          path?: string
          phase?: string
          ticket_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "operation_files_consortium_id_asset_id_fkey"
            columns: ["consortium_id", "asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "operation_files_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operation_files_consortium_id_ticket_id_fkey"
            columns: ["consortium_id", "ticket_id"]
            isOneToOne: false
            referencedRelation: "maintenance_tickets"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      operation_notifications: {
        Row: {
          consortium_id: string
          created_at: string
          dedupe_key: string
          id: string
          message: string
          resource_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          created_at?: string
          dedupe_key: string
          id?: string
          message: string
          resource_id: string
          user_id: string
        }
        Update: {
          consortium_id?: string
          created_at?: string
          dedupe_key?: string
          id?: string
          message?: string
          resource_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "operation_notifications_consortium_id_user_id_fkey"
            columns: ["consortium_id", "user_id"]
            isOneToOne: false
            referencedRelation: "consortium_members"
            referencedColumns: ["consortium_id", "user_id"]
          },
        ]
      }
      organization_billing_events: {
        Row: {
          actor_id: string | null
          amount_cents: number | null
          currency: string
          details: NonNullable<Json>
          from_plan: string | null
          id: string
          kind: string
          occurred_at: string
          organization_id: string
          provider_reference: string | null
          subscription_id: string
          to_plan: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          amount_cents?: number | null
          currency?: string
          details?: NonNullable<Json>
          from_plan?: string | null
          id?: string
          kind: string
          occurred_at?: string
          organization_id: string
          provider_reference?: string | null
          subscription_id: string
          to_plan?: string | null
        }
        Update: {
          actor_id?: string | null
          amount_cents?: number | null
          currency?: string
          details?: NonNullable<Json>
          from_plan?: string | null
          id?: string
          kind?: string
          occurred_at?: string
          organization_id?: string
          provider_reference?: string | null
          subscription_id?: string
          to_plan?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_billing_events_from_plan_fkey"
            columns: ["from_plan"]
            isOneToOne: false
            referencedRelation: "saas_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_billing_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_billing_events_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "organization_subscriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_billing_events_to_plan_fkey"
            columns: ["to_plan"]
            isOneToOne: false
            referencedRelation: "saas_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_onboarding: {
        Row: {
          created_at: string
          current_step: number
          organization_id: string
          skipped_steps: number[]
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_step?: number
          organization_id: string
          skipped_steps?: number[]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          current_step?: number
          organization_id?: string
          skipped_steps?: number[]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_onboarding_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_subscriptions: {
        Row: {
          billing_interval: string
          cancel_at_period_end: boolean
          canceled_at: string | null
          created_at: string
          currency: string
          current_period_end: string | null
          current_period_start: string | null
          id: string
          organization_id: string
          pending_plan: string | null
          pending_requested_at: string | null
          plan: string
          price_cents: number | null
          pricing_mode: string
          provider: string | null
          provider_subscription_id: string | null
          status: string
          trial_ends_at: string | null
          trial_started_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          billing_interval?: string
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          created_at?: string
          currency?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          organization_id: string
          pending_plan?: string | null
          pending_requested_at?: string | null
          plan: string
          price_cents?: number | null
          pricing_mode: string
          provider?: string | null
          provider_subscription_id?: string | null
          status: string
          trial_ends_at?: string | null
          trial_started_at?: string | null
          updated_at?: string
        }
        Update: {
          billing_interval?: string
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          created_at?: string
          currency?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          organization_id?: string
          pending_plan?: string | null
          pending_requested_at?: string | null
          plan?: string
          price_cents?: number | null
          pricing_mode?: string
          provider?: string | null
          provider_subscription_id?: string | null
          status?: string
          trial_ends_at?: string | null
          trial_started_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_subscriptions_pending_plan_fkey"
            columns: ["pending_plan"]
            isOneToOne: false
            referencedRelation: "saas_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_subscriptions_plan_fkey"
            columns: ["plan"]
            isOneToOne: false
            referencedRelation: "saas_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          archived_at: string | null
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      payable_events: {
        Row: {
          action: string
          actor_id: string | null
          consortium_id: string
          created_at: string
          details: string
          id: string
          resource_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          consortium_id: string
          created_at?: string
          details?: string
          id?: string
          resource_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          consortium_id?: string
          created_at?: string
          details?: string
          id?: string
          resource_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payable_events_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      payable_movements: {
        Row: {
          amount_cents: number
          bill_id: string
          consortium_id: string
          created_at: string
          id: string
          kind: string
          payment_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          bill_id: string
          consortium_id: string
          created_at?: string
          id?: string
          kind: string
          payment_id?: string | null
        }
        Update: {
          amount_cents?: number
          bill_id?: string
          consortium_id?: string
          created_at?: string
          id?: string
          kind?: string
          payment_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payable_movements_consortium_id_bill_id_fkey"
            columns: ["consortium_id", "bill_id"]
            isOneToOne: false
            referencedRelation: "supplier_bills"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "payable_movements_consortium_id_payment_id_fkey"
            columns: ["consortium_id", "payment_id"]
            isOneToOne: false
            referencedRelation: "supplier_payments"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      payable_settings: {
        Row: {
          consortium_id: string
          proposed_by: string | null
          proposed_threshold_cents: number | null
          threshold_cents: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          proposed_by?: string | null
          proposed_threshold_cents?: number | null
          threshold_cents?: number
          updated_at?: string
        }
        Update: {
          consortium_id?: string
          proposed_by?: string | null
          proposed_threshold_cents?: number | null
          threshold_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payable_settings_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: true
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_allocations: {
        Row: {
          amount_cents: number
          consortium_id: string
          created_at: string
          entry_id: string
          id: string
          payment_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          consortium_id: string
          created_at?: string
          entry_id: string
          id?: string
          payment_id: string
        }
        Update: {
          amount_cents?: number
          consortium_id?: string
          created_at?: string
          entry_id?: string
          id?: string
          payment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_allocations_consortium_id_payment_id_fkey"
            columns: ["consortium_id", "payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "payment_allocations_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: true
            referencedRelation: "account_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_events: {
        Row: {
          consortium_id: string
          created_at: string
          event_key: string
          id: string
          intent_id: string
          outcome: string
          provider_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          created_at?: string
          event_key: string
          id?: string
          intent_id: string
          outcome: string
          provider_id: string
          status: string
        }
        Update: {
          consortium_id?: string
          created_at?: string
          event_key?: string
          id?: string
          intent_id?: string
          outcome?: string
          provider_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_events_consortium_id_intent_id_fkey"
            columns: ["consortium_id", "intent_id"]
            isOneToOne: false
            referencedRelation: "payment_intents"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      payment_intents: {
        Row: {
          amount_cents: number
          charge_id: string
          checkout_url: string | null
          collector_id: string
          consortium_id: string
          created_at: string
          expires_at: string
          id: string
          live: boolean
          provider: string
          provider_reference: string | null
          state: string
          unit_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          charge_id: string
          checkout_url?: string | null
          collector_id: string
          consortium_id: string
          created_at?: string
          expires_at?: string
          id?: string
          live?: boolean
          provider: string
          provider_reference?: string | null
          state?: string
          unit_id: string
          user_id: string
        }
        Update: {
          amount_cents?: number
          charge_id?: string
          checkout_url?: string | null
          collector_id?: string
          consortium_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          live?: boolean
          provider?: string
          provider_reference?: string | null
          state?: string
          unit_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_intents_consortium_id_charge_id_fkey"
            columns: ["consortium_id", "charge_id"]
            isOneToOne: false
            referencedRelation: "unit_charges"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "payment_intents_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_intents_consortium_id_unit_id_fkey"
            columns: ["consortium_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      payment_mandates: {
        Row: {
          amount_cents: number
          cancelled_at: string | null
          consent: string
          consortium_id: string
          created_at: string
          id: string
          limit_cents: number
          state: string
          unit_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          cancelled_at?: string | null
          consent: string
          consortium_id: string
          created_at?: string
          id?: string
          limit_cents: number
          state?: string
          unit_id: string
          user_id: string
        }
        Update: {
          amount_cents?: number
          cancelled_at?: string | null
          consent?: string
          consortium_id?: string
          created_at?: string
          id?: string
          limit_cents?: number
          state?: string
          unit_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_mandates_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_mandates_consortium_id_unit_id_fkey"
            columns: ["consortium_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      payment_plans: {
        Row: {
          amount_cents: number
          consortium_id: string
          created_at: string
          first_due: string
          id: string
          installments: number
          name: string
          reason: string
          unit_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          consortium_id: string
          created_at?: string
          first_due: string
          id?: string
          installments: number
          name: string
          reason: string
          unit_id: string
        }
        Update: {
          amount_cents?: number
          consortium_id?: string
          created_at?: string
          first_due?: string
          id?: string
          installments?: number
          name?: string
          reason?: string
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_plans_consortium_id_unit_id_fkey"
            columns: ["consortium_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      payment_proofs: {
        Row: {
          amount_cents: number
          charge_id: string
          consortium_id: string
          created_at: string
          id: string
          object_path: string
          reference: string
          state: string
          unit_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          charge_id: string
          consortium_id: string
          created_at?: string
          id?: string
          object_path: string
          reference: string
          state?: string
          unit_id: string
          user_id: string
        }
        Update: {
          amount_cents?: number
          charge_id?: string
          consortium_id?: string
          created_at?: string
          id?: string
          object_path?: string
          reference?: string
          state?: string
          unit_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_proofs_consortium_id_charge_id_fkey"
            columns: ["consortium_id", "charge_id"]
            isOneToOne: false
            referencedRelation: "unit_charges"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "payment_proofs_consortium_id_unit_id_fkey"
            columns: ["consortium_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      payment_responsibilities: {
        Row: {
          concept: string
          consortium_id: string
          ends_on: string | null
          id: string
          resident_id: string
          starts_on: string
          unit_id: string
        }
        ComputedFields: never
        Insert: {
          concept: string
          consortium_id: string
          ends_on?: string | null
          id?: string
          resident_id: string
          starts_on: string
          unit_id: string
        }
        Update: {
          concept?: string
          consortium_id?: string
          ends_on?: string | null
          id?: string
          resident_id?: string
          starts_on?: string
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_responsibilities_consortium_id_resident_id_fkey"
            columns: ["consortium_id", "resident_id"]
            isOneToOne: false
            referencedRelation: "residents"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "payment_responsibilities_consortium_id_unit_id_fkey"
            columns: ["consortium_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_cents: number
          applied_cents: number
          consortium_id: string
          created_at: string
          id: string
          intent_id: string
          provider_id: string
          provider_updated_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          applied_cents?: number
          consortium_id: string
          created_at?: string
          id?: string
          intent_id: string
          provider_id: string
          provider_updated_at: string
          status: string
        }
        Update: {
          amount_cents?: number
          applied_cents?: number
          consortium_id?: string
          created_at?: string
          id?: string
          intent_id?: string
          provider_id?: string
          provider_updated_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_consortium_id_intent_id_fkey"
            columns: ["consortium_id", "intent_id"]
            isOneToOne: false
            referencedRelation: "payment_intents"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      platform_access_events: {
        Row: {
          action: string
          actor_id: string
          id: string
          occurred_at: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          id?: string
          occurred_at?: string
        }
        Update: {
          action?: string
          actor_id?: string
          id?: string
          occurred_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      property_bank_details: {
        Row: {
          account_holder: string | null
          bank_alias: string | null
          bank_name: string | null
          cbu: string | null
          consortium_id: string
        }
        ComputedFields: never
        Insert: {
          account_holder?: string | null
          bank_alias?: string | null
          bank_name?: string | null
          cbu?: string | null
          consortium_id: string
        }
        Update: {
          account_holder?: string | null
          bank_alias?: string | null
          bank_name?: string | null
          cbu?: string | null
          consortium_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_bank_details_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: true
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      property_files: {
        Row: {
          consortium_id: string
          id: string
          kind: string
          label: string
          path: string
          unit_id: string | null
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          id?: string
          kind: string
          label: string
          path: string
          unit_id?: string | null
        }
        Update: {
          consortium_id?: string
          id?: string
          kind?: string
          label?: string
          path?: string
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "property_files_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_files_consortium_id_unit_id_fkey"
            columns: ["consortium_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      property_history: {
        Row: {
          actor_id: string | null
          consortium_id: string
          created_at: string
          entity: string
          entity_id: string
          fields: string[]
          id: string
          operation: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          consortium_id: string
          created_at?: string
          entity: string
          entity_id: string
          fields: string[]
          id?: string
          operation: string
        }
        Update: {
          actor_id?: string | null
          consortium_id?: string
          created_at?: string
          entity?: string
          entity_id?: string
          fields?: string[]
          id?: string
          operation?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_history_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      reservations: {
        Row: {
          area_id: string
          consortium_id: string
          created_at: string
          deposit_cents: number
          deposit_entry_id: string | null
          ends_at: string
          fee_entry_id: string | null
          id: string
          people: number
          price_cents: number
          reason: string | null
          request_key: string
          rules_snapshot: NonNullable<Json>
          starts_at: string
          state: string
          unit_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          area_id: string
          consortium_id: string
          created_at?: string
          deposit_cents: number
          deposit_entry_id?: string | null
          ends_at: string
          fee_entry_id?: string | null
          id?: string
          people: number
          price_cents: number
          reason?: string | null
          request_key: string
          rules_snapshot: NonNullable<Json>
          starts_at: string
          state?: string
          unit_id: string
          user_id: string
        }
        Update: {
          area_id?: string
          consortium_id?: string
          created_at?: string
          deposit_cents?: number
          deposit_entry_id?: string | null
          ends_at?: string
          fee_entry_id?: string | null
          id?: string
          people?: number
          price_cents?: number
          reason?: string | null
          request_key?: string
          rules_snapshot?: NonNullable<Json>
          starts_at?: string
          state?: string
          unit_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reservations_consortium_id_area_id_fkey"
            columns: ["consortium_id", "area_id"]
            isOneToOne: false
            referencedRelation: "common_areas"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "reservations_consortium_id_unit_id_fkey"
            columns: ["consortium_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "reservations_consortium_id_user_id_fkey"
            columns: ["consortium_id", "user_id"]
            isOneToOne: false
            referencedRelation: "consortium_members"
            referencedColumns: ["consortium_id", "user_id"]
          },
          {
            foreignKeyName: "reservations_deposit_entry_id_fkey"
            columns: ["deposit_entry_id"]
            isOneToOne: false
            referencedRelation: "account_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_fee_entry_id_fkey"
            columns: ["fee_entry_id"]
            isOneToOne: false
            referencedRelation: "account_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      residents: {
        Row: {
          archived_at: string | null
          consortium_id: string
          cuit: string | null
          dni: string | null
          email: string | null
          emergency_contact: string | null
          id: string
          name: string
          phone: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          consortium_id: string
          cuit?: string | null
          dni?: string | null
          email?: string | null
          emergency_contact?: string | null
          id?: string
          name: string
          phone?: string | null
          user_id?: string | null
        }
        Update: {
          archived_at?: string | null
          consortium_id?: string
          cuit?: string | null
          dni?: string | null
          email?: string | null
          emergency_contact?: string | null
          id?: string
          name?: string
          phone?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "residents_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "residents_consortium_id_user_id_fkey"
            columns: ["consortium_id", "user_id"]
            isOneToOne: true
            referencedRelation: "consortium_members"
            referencedColumns: ["consortium_id", "user_id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          created_at: string
          id: string
          permission: string
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          permission: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          created_at?: string
          id?: string
          permission?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: []
      }
      saas_invoices: {
        Row: {
          amount_cents: number
          created_at: string
          currency: string
          id: string
          issued_at: string | null
          organization_id: string
          paid_at: string | null
          period_end: string
          period_start: string
          provider_reference: string | null
          status: string
          subscription_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          currency?: string
          id?: string
          issued_at?: string | null
          organization_id: string
          paid_at?: string | null
          period_end: string
          period_start: string
          provider_reference?: string | null
          status: string
          subscription_id: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          currency?: string
          id?: string
          issued_at?: string | null
          organization_id?: string
          paid_at?: string | null
          period_end?: string
          period_start?: string
          provider_reference?: string | null
          status?: string
          subscription_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saas_invoices_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saas_invoices_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "organization_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      saas_plan_audits: {
        Row: {
          actor_id: string
          after_state: NonNullable<Json>
          before_state: NonNullable<Json>
          id: string
          occurred_at: string
          plan: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          after_state: NonNullable<Json>
          before_state: NonNullable<Json>
          id?: string
          occurred_at?: string
          plan: string
        }
        Update: {
          actor_id?: string
          after_state?: NonNullable<Json>
          before_state?: NonNullable<Json>
          id?: string
          occurred_at?: string
          plan?: string
        }
        Relationships: [
          {
            foreignKeyName: "saas_plan_audits_plan_fkey"
            columns: ["plan"]
            isOneToOne: false
            referencedRelation: "saas_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      saas_plans: {
        Row: {
          active: boolean
          billing_interval: string
          currency: string
          description: string
          display_name: string
          features: string[]
          id: string
          limits: NonNullable<Json>
          price_cents: number | null
          pricing_mode: string
          trial_days: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          billing_interval?: string
          currency?: string
          description: string
          display_name: string
          features: string[]
          id: string
          limits?: NonNullable<Json>
          price_cents?: number | null
          pricing_mode: string
          trial_days?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          billing_interval?: string
          currency?: string
          description?: string
          display_name?: string
          features?: string[]
          id?: string
          limits?: NonNullable<Json>
          price_cents?: number | null
          pricing_mode?: string
          trial_days?: number
          updated_at?: string
        }
        Relationships: []
      }
      service_accounts: {
        Row: {
          archived_at: string | null
          category_id: string
          consortium_id: string
          contract_id: string | null
          created_at: string
          customer_number: string
          document_id: string | null
          electronic_code: string
          id: string
          name: string
          next_due_on: string | null
          payment_mode: string
          period_months: number
          portal_url: string
          reminder_days: number
          supplier_id: string
          supply_number: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          category_id: string
          consortium_id: string
          contract_id?: string | null
          created_at?: string
          customer_number?: string
          document_id?: string | null
          electronic_code?: string
          id?: string
          name: string
          next_due_on?: string | null
          payment_mode: string
          period_months: number
          portal_url?: string
          reminder_days?: number
          supplier_id: string
          supply_number?: string
        }
        Update: {
          archived_at?: string | null
          category_id?: string
          consortium_id?: string
          contract_id?: string | null
          created_at?: string
          customer_number?: string
          document_id?: string | null
          electronic_code?: string
          id?: string
          name?: string
          next_due_on?: string | null
          payment_mode?: string
          period_months?: number
          portal_url?: string
          reminder_days?: number
          supplier_id?: string
          supply_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_accounts_consortium_id_category_id_fkey"
            columns: ["consortium_id", "category_id"]
            isOneToOne: false
            referencedRelation: "supplier_categories"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "service_accounts_consortium_id_contract_id_fkey"
            columns: ["consortium_id", "contract_id"]
            isOneToOne: false
            referencedRelation: "supplier_contracts"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "service_accounts_consortium_id_document_id_fkey"
            columns: ["consortium_id", "document_id"]
            isOneToOne: false
            referencedRelation: "book_documents"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "service_accounts_consortium_id_supplier_id_fkey"
            columns: ["consortium_id", "supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      settlements: {
        Row: {
          budget_id: string | null
          consortium_id: string
          created_at: string
          due_on: string
          id: string
          period: string
          published_at: string | null
          snapshot: Json | null
          state: string
        }
        ComputedFields: never
        Insert: {
          budget_id?: string | null
          consortium_id: string
          created_at?: string
          due_on: string
          id?: string
          period: string
          published_at?: string | null
          snapshot?: Json | null
          state?: string
        }
        Update: {
          budget_id?: string | null
          consortium_id?: string
          created_at?: string
          due_on?: string
          id?: string
          period?: string
          published_at?: string | null
          snapshot?: Json | null
          state?: string
        }
        Relationships: [
          {
            foreignKeyName: "settlements_consortium_id_budget_id_fkey"
            columns: ["consortium_id", "budget_id"]
            isOneToOne: false
            referencedRelation: "budgets"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "settlements_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_bank_versions: {
        Row: {
          alias: string
          bank_name: string
          cbu: string
          consortium_id: string
          created_at: string
          evidence: string
          holder: string
          id: string
          proposed_by: string
          supplier_id: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          alias?: string
          bank_name?: string
          cbu: string
          consortium_id: string
          created_at?: string
          evidence: string
          holder: string
          id?: string
          proposed_by: string
          supplier_id: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          alias?: string
          bank_name?: string
          cbu?: string
          consortium_id?: string
          created_at?: string
          evidence?: string
          holder?: string
          id?: string
          proposed_by?: string
          supplier_id?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_bank_versions_consortium_id_supplier_id_fkey"
            columns: ["consortium_id", "supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      supplier_bill_exports: {
        Row: {
          bill_id: string
          budget_item_id: string | null
          consortium_id: string
          created_at: string
          expense_id: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          bill_id: string
          budget_item_id?: string | null
          consortium_id: string
          created_at?: string
          expense_id?: string | null
          id?: string
        }
        Update: {
          bill_id?: string
          budget_item_id?: string | null
          consortium_id?: string
          created_at?: string
          expense_id?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_bill_exports_budget_item_id_fkey"
            columns: ["budget_item_id"]
            isOneToOne: true
            referencedRelation: "budget_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_bill_exports_consortium_id_bill_id_fkey"
            columns: ["consortium_id", "bill_id"]
            isOneToOne: false
            referencedRelation: "supplier_bills"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "supplier_bill_exports_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: true
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_bills: {
        Row: {
          amount_cents: number | null
          category_id: string
          concept: string
          consortium_id: string
          created_at: string
          created_by: string
          document_id: string | null
          due_on: string
          id: string
          invoice_key: string | null
          invoice_number: string
          issued_on: string
          net_cents: number
          period: string
          recurring: boolean
          service_id: string | null
          state: string
          supplier_id: string
          tax_cents: number
        }
        ComputedFields: never
        Insert: {
          amount_cents?: never
          category_id: string
          concept: string
          consortium_id: string
          created_at?: string
          created_by: string
          document_id?: string | null
          due_on: string
          id?: string
          invoice_key?: never
          invoice_number: string
          issued_on: string
          net_cents: number
          period: string
          recurring?: boolean
          service_id?: string | null
          state?: string
          supplier_id: string
          tax_cents: number
        }
        Update: {
          amount_cents?: never
          category_id?: string
          concept?: string
          consortium_id?: string
          created_at?: string
          created_by?: string
          document_id?: string | null
          due_on?: string
          id?: string
          invoice_key?: never
          invoice_number?: string
          issued_on?: string
          net_cents?: number
          period?: string
          recurring?: boolean
          service_id?: string | null
          state?: string
          supplier_id?: string
          tax_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "supplier_bills_consortium_id_category_id_fkey"
            columns: ["consortium_id", "category_id"]
            isOneToOne: false
            referencedRelation: "supplier_categories"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "supplier_bills_consortium_id_document_id_fkey"
            columns: ["consortium_id", "document_id"]
            isOneToOne: false
            referencedRelation: "book_documents"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "supplier_bills_consortium_id_service_id_fkey"
            columns: ["consortium_id", "service_id"]
            isOneToOne: false
            referencedRelation: "service_accounts"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "supplier_bills_consortium_id_supplier_id_fkey"
            columns: ["consortium_id", "supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      supplier_categories: {
        Row: {
          consortium_id: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          consortium_id?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_categories_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_contracts: {
        Row: {
          certificate_expires_on: string | null
          consortium_id: string
          created_at: string
          details: string
          document_id: string | null
          ends_on: string | null
          id: string
          insurance_expires_on: string | null
          name: string
          period_months: number
          starts_on: string
          supplier_id: string
          tariff_cents: number
        }
        ComputedFields: never
        Insert: {
          certificate_expires_on?: string | null
          consortium_id: string
          created_at?: string
          details?: string
          document_id?: string | null
          ends_on?: string | null
          id?: string
          insurance_expires_on?: string | null
          name: string
          period_months: number
          starts_on: string
          supplier_id: string
          tariff_cents: number
        }
        Update: {
          certificate_expires_on?: string | null
          consortium_id?: string
          created_at?: string
          details?: string
          document_id?: string | null
          ends_on?: string | null
          id?: string
          insurance_expires_on?: string | null
          name?: string
          period_months?: number
          starts_on?: string
          supplier_id?: string
          tariff_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "supplier_contracts_consortium_id_document_id_fkey"
            columns: ["consortium_id", "document_id"]
            isOneToOne: false
            referencedRelation: "book_documents"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "supplier_contracts_consortium_id_supplier_id_fkey"
            columns: ["consortium_id", "supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      supplier_payments: {
        Row: {
          amount_cents: number
          attempts: number
          bank_version_id: string | null
          bill_id: string
          consortium_id: string
          created_at: string
          failure_reason: string | null
          id: string
          mode: string
          paid_at: string | null
          proof_version_id: string | null
          reference: string | null
          request_key: string
          scheduled_on: string | null
          state: string
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          attempts?: number
          bank_version_id?: string | null
          bill_id: string
          consortium_id: string
          created_at?: string
          failure_reason?: string | null
          id?: string
          mode: string
          paid_at?: string | null
          proof_version_id?: string | null
          reference?: string | null
          request_key: string
          scheduled_on?: string | null
          state: string
          verified_by?: string | null
        }
        Update: {
          amount_cents?: number
          attempts?: number
          bank_version_id?: string | null
          bill_id?: string
          consortium_id?: string
          created_at?: string
          failure_reason?: string | null
          id?: string
          mode?: string
          paid_at?: string | null
          proof_version_id?: string | null
          reference?: string | null
          request_key?: string
          scheduled_on?: string | null
          state?: string
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_payments_consortium_id_bank_version_id_fkey"
            columns: ["consortium_id", "bank_version_id"]
            isOneToOne: false
            referencedRelation: "supplier_bank_versions"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "supplier_payments_consortium_id_bill_id_fkey"
            columns: ["consortium_id", "bill_id"]
            isOneToOne: false
            referencedRelation: "supplier_bills"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "supplier_payments_consortium_id_proof_version_id_fkey"
            columns: ["consortium_id", "proof_version_id"]
            isOneToOne: false
            referencedRelation: "book_versions"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      supplier_quotes: {
        Row: {
          amount_cents: number
          consortium_id: string
          created_at: string
          document_id: string | null
          id: string
          notes: string
          request_id: string
          supplier_id: string
          valid_until: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          consortium_id: string
          created_at?: string
          document_id?: string | null
          id?: string
          notes?: string
          request_id: string
          supplier_id: string
          valid_until: string
        }
        Update: {
          amount_cents?: number
          consortium_id?: string
          created_at?: string
          document_id?: string | null
          id?: string
          notes?: string
          request_id?: string
          supplier_id?: string
          valid_until?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_quotes_consortium_id_document_id_fkey"
            columns: ["consortium_id", "document_id"]
            isOneToOne: false
            referencedRelation: "book_documents"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "supplier_quotes_consortium_id_request_id_fkey"
            columns: ["consortium_id", "request_id"]
            isOneToOne: false
            referencedRelation: "supplier_requests"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "supplier_quotes_consortium_id_supplier_id_fkey"
            columns: ["consortium_id", "supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      supplier_requests: {
        Row: {
          consortium_id: string
          created_at: string
          details: string
          due_on: string
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          created_at?: string
          details: string
          due_on: string
          id?: string
          title: string
        }
        Update: {
          consortium_id?: string
          created_at?: string
          details?: string
          due_on?: string
          id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_requests_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_reviews: {
        Row: {
          comments: string
          consortium_id: string
          created_at: string
          created_by: string
          id: string
          score: number
          supplier_id: string
          work_order_id: string
        }
        ComputedFields: never
        Insert: {
          comments: string
          consortium_id: string
          created_at?: string
          created_by: string
          id?: string
          score: number
          supplier_id: string
          work_order_id: string
        }
        Update: {
          comments?: string
          consortium_id?: string
          created_at?: string
          created_by?: string
          id?: string
          score?: number
          supplier_id?: string
          work_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_reviews_consortium_id_supplier_id_fkey"
            columns: ["consortium_id", "supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "supplier_reviews_consortium_id_work_order_id_fkey"
            columns: ["consortium_id", "work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address: string
          category_id: string
          consortium_id: string
          contact: string
          created_at: string
          cuit: string | null
          email: string
          id: string
          name: string
          phone: string
          reference_id: string
          state: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          category_id: string
          consortium_id: string
          contact?: string
          created_at?: string
          cuit?: string | null
          email?: string
          id?: string
          name: string
          phone?: string
          reference_id: string
          state?: string
          updated_at?: string
        }
        Update: {
          address?: string
          category_id?: string
          consortium_id?: string
          contact?: string
          created_at?: string
          cuit?: string | null
          email?: string
          id?: string
          name?: string
          phone?: string
          reference_id?: string
          state?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_consortium_id_category_id_fkey"
            columns: ["consortium_id", "category_id"]
            isOneToOne: false
            referencedRelation: "supplier_categories"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "suppliers_consortium_id_fkey"
            columns: ["consortium_id"]
            isOneToOne: false
            referencedRelation: "consortiums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suppliers_consortium_id_reference_id_fkey"
            columns: ["consortium_id", "reference_id"]
            isOneToOne: true
            referencedRelation: "book_references"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      unit_charges: {
        Row: {
          amount_cents: number
          consortium_id: string
          due_on: string
          id: string
          prior_cents: number
          settlement_id: string
          snapshot: NonNullable<Json>
          unit_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          consortium_id: string
          due_on: string
          id?: string
          prior_cents: number
          settlement_id: string
          snapshot: NonNullable<Json>
          unit_id: string
        }
        Update: {
          amount_cents?: number
          consortium_id?: string
          due_on?: string
          id?: string
          prior_cents?: number
          settlement_id?: string
          snapshot?: NonNullable<Json>
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "unit_charges_consortium_id_settlement_id_fkey"
            columns: ["consortium_id", "settlement_id"]
            isOneToOne: false
            referencedRelation: "settlements"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "unit_charges_consortium_id_unit_id_fkey"
            columns: ["consortium_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      unit_coefficients: {
        Row: {
          consortium_id: string
          effective_from: string
          expenses: number
          id: string
          ownership: number
          unit_id: string
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          effective_from: string
          expenses: number
          id?: string
          ownership: number
          unit_id: string
        }
        Update: {
          consortium_id?: string
          effective_from?: string
          expenses?: number
          id?: string
          ownership?: number
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "unit_coefficients_consortium_id_unit_id_fkey"
            columns: ["consortium_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      unit_ownerships: {
        Row: {
          consortium_id: string
          ends_on: string | null
          id: string
          resident_id: string
          share: number
          starts_on: string
          unit_id: string
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          ends_on?: string | null
          id?: string
          resident_id: string
          share: number
          starts_on: string
          unit_id: string
        }
        Update: {
          consortium_id?: string
          ends_on?: string | null
          id?: string
          resident_id?: string
          share?: number
          starts_on?: string
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "unit_ownerships_consortium_id_resident_id_fkey"
            columns: ["consortium_id", "resident_id"]
            isOneToOne: false
            referencedRelation: "residents"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "unit_ownerships_consortium_id_unit_id_fkey"
            columns: ["consortium_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      unit_relationships: {
        Row: {
          consortium_id: string
          description: string | null
          id: string
          related_unit_id: string
          unit_id: string
        }
        ComputedFields: never
        Insert: {
          consortium_id: string
          description?: string | null
          id?: string
          related_unit_id: string
          unit_id: string
        }
        Update: {
          consortium_id?: string
          description?: string | null
          id?: string
          related_unit_id?: string
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "unit_relationships_consortium_id_related_unit_id_fkey"
            columns: ["consortium_id", "related_unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "unit_relationships_consortium_id_unit_id_fkey"
            columns: ["consortium_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      units: {
        Row: {
          archived_at: string | null
          billing_group_id: string | null
          cadastral_code: string | null
          common_area: number | null
          consortium_id: string
          covered: number | null
          floor_id: string
          id: string
          kind: string
          meters: string | null
          name: string
          registry_code: string
          semi_covered: number | null
          total_area: number | null
          uncovered: number | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          billing_group_id?: string | null
          cadastral_code?: string | null
          common_area?: number | null
          consortium_id: string
          covered?: number | null
          floor_id: string
          id?: string
          kind: string
          meters?: string | null
          name: string
          registry_code: string
          semi_covered?: number | null
          total_area?: never
          uncovered?: number | null
        }
        Update: {
          archived_at?: string | null
          billing_group_id?: string | null
          cadastral_code?: string | null
          common_area?: number | null
          consortium_id?: string
          covered?: number | null
          floor_id?: string
          id?: string
          kind?: string
          meters?: string | null
          name?: string
          registry_code?: string
          semi_covered?: number | null
          total_area?: never
          uncovered?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "units_consortium_id_billing_group_id_fkey"
            columns: ["consortium_id", "billing_group_id"]
            isOneToOne: false
            referencedRelation: "billing_groups"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "units_consortium_id_floor_id_fkey"
            columns: ["consortium_id", "floor_id"]
            isOneToOne: false
            referencedRelation: "floors"
            referencedColumns: ["consortium_id", "id"]
          },
        ]
      }
      votes: {
        Row: {
          ballot_id: string
          choice: string
          consortium_id: string
          created_at: string
          id: string
          unit_id: string
          user_id: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          ballot_id: string
          choice: string
          consortium_id: string
          created_at?: string
          id?: string
          unit_id: string
          user_id: string
          weight: number
        }
        Update: {
          ballot_id?: string
          choice?: string
          consortium_id?: string
          created_at?: string
          id?: string
          unit_id?: string
          user_id?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "votes_consortium_id_ballot_id_fkey"
            columns: ["consortium_id", "ballot_id"]
            isOneToOne: false
            referencedRelation: "assembly_ballots"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "votes_consortium_id_unit_id_fkey"
            columns: ["consortium_id", "unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "votes_consortium_id_user_id_fkey"
            columns: ["consortium_id", "user_id"]
            isOneToOne: false
            referencedRelation: "consortium_members"
            referencedColumns: ["consortium_id", "user_id"]
          },
        ]
      }
      work_orders: {
        Row: {
          completed_at: string | null
          completion_notes: string | null
          consortium_id: string
          created_at: string
          details: string
          due_on: string
          id: string
          quote_id: string | null
          state: string
          supplier_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          completion_notes?: string | null
          consortium_id: string
          created_at?: string
          details?: string
          due_on: string
          id?: string
          quote_id?: string | null
          state?: string
          supplier_id: string
          title: string
        }
        Update: {
          completed_at?: string | null
          completion_notes?: string | null
          consortium_id?: string
          created_at?: string
          details?: string
          due_on?: string
          id?: string
          quote_id?: string | null
          state?: string
          supplier_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_orders_consortium_id_supplier_id_fkey"
            columns: ["consortium_id", "supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["consortium_id", "id"]
          },
          {
            foreignKeyName: "work_orders_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "supplier_quotes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invitation: { Args: { invitation_id: string }; Returns: undefined }
      accounting_command: {
        Args: { cid: string; op: string; p: Json }
        Returns: string
      }
      ai_finish: {
        Args: {
          code: string
          elapsed: number
          metrics: Json
          ok: boolean
          target: string
        }
        Returns: undefined
      }
      ai_reserve: {
        Args: {
          cid: string
          feature_name: string
          model_name: string
          usr: string
        }
        Returns: string
      }
      automation_command: {
        Args: { cid: string; op: string; p: Json }
        Returns: undefined
      }
      book_access: {
        Args: { purpose: string; target: string }
        Returns: undefined
      }
      claim_community_deliveries: {
        Args: { target_cid?: string }
        Returns: {
          announcement_id: string
          attempts: number
          channel: string
          claim_id: string | null
          consortium_id: string
          created_at: string
          id: string
          last_error: string | null
          next_attempt_at: string
          provider_id: string | null
          state: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "community_deliveries"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      collection_access: {
        Args: { cid: string; kind: string; resource: string }
        Returns: undefined
      }
      collection_charge_balances: {
        Args: { cid: string }
        Returns: {
          charge_id: string
          paid_cents: number
        }[]
      }
      collection_command: {
        Args: { cid: string; op: string; p: Json }
        Returns: string
      }
      collection_verified: { Args: { cid: string; p: Json }; Returns: string }
      community_availability: {
        Args: { cid: string }
        Returns: {
          area_id: string
          ends_at: string
          id: string
          starts_at: string
          state: string
        }[]
      }
      community_command: {
        Args: { cid: string; op: string; p: Json }
        Returns: string
      }
      community_delivery_allowed: {
        Args: { mid: string; usr: string }
        Returns: boolean
      }
      create_property_consortium: {
        Args: { label: string; org: string }
        Returns: string
      }
      document_ai_command: {
        Args: { cid: string; op: string; p: Json }
        Returns: Json
      }
      finance_command: {
        Args: { cid: string; operation: string; payload: Json }
        Returns: string
      }
      has_permission: {
        Args: { action: string; target: string }
        Returns: boolean
      }
      is_platform_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      knowledge_claim: { Args: Record<PropertyKey, never>; Returns: Json }
      knowledge_enqueue: {
        Args: {
          active?: boolean
          cid: string
          model_name: string
          overlap_size?: number
          sensitivity?: string
          size?: number
          vid: string
        }
        Returns: string
      }
      knowledge_finish: {
        Args: {
          claim: string
          consumption: Json
          failed?: boolean
          jid: string
          parts: Json
        }
        Returns: undefined
      }
      knowledge_search: {
        Args: {
          cid: string
          document_filter?: string
          minimum?: number
          model_name: string
          q: string
          query_vector?: string
          top_k?: number
        }
        Returns: {
          chunk_id: string
          content: string
          document_id: string
          page: number
          score: number
          section: string
          title: string
          version_id: string
        }[]
      }
      operations_command: {
        Args: { cid: string; op: string; p: Json }
        Returns: string
      }
      payable_command: {
        Args: { cid: string; op: string; p: Json }
        Returns: string
      }
      platform_metrics: { Args: Record<PropertyKey, never>; Returns: Json }
      property_admins: {
        Args: { target: string }
        Returns: {
          display_name: string
          user_id: string
        }[]
      }
      saas_can_use: {
        Args: { requested_consortium: string; requested_feature: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role:
        | "SUPER_ADMIN"
        | "ADMIN"
        | "ACCOUNTANT"
        | "BOARD_MEMBER"
        | "OWNER"
        | "TENANT"
        | "MAINTENANCE"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "SUPER_ADMIN",
        "ADMIN",
        "ACCOUNTANT",
        "BOARD_MEMBER",
        "OWNER",
        "TENANT",
        "MAINTENANCE",
      ],
    },
  },
} as const
