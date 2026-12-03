export type RoleType = 'coordinateur' | 'financeur' | 'commune' | 'entreprise' | 'distributeur'
export type ProjectStatus = 'Planifié' | 'En cours' | 'En attente' | 'Terminé' | 'Bloqué'
export type TaskStatus = 'À faire' | 'En cours' | 'Terminée'
export type BlockageStatus = 'Ouvert' | 'Résolu'
export type BlockagePriority = 'Normale' | 'Haute' | 'Urgente'
export type DecisionStatus = 'En attente' | 'Reçue'

export interface User {
  id: number
  email: string
  full_name: string
  role: RoleType
  actor_id?: number | null
  actor_nom?: string | null
  is_active: boolean
  created_at: string
}

export interface Acteur {
  id: number
  nom: string
  type: RoleType
  organisation: string
  contact: string
  role_programme?: string | null
  attente_principale?: string | null
  pouvoir_decision?: string | null
  created_at: string
  nb_taches: number
  nb_blocages_attendus: number
}

export interface ActeurMini {
  id: number
  nom: string
  type: RoleType
  organisation: string
  contact: string
}

export interface Projet {
  id: number
  nom: string
  programme: string
  ecole?: string | null
  commune_nom?: string | null
  description?: string | null
  date_debut: string
  date_fin: string
  statut: ProjectStatus
  budget_estime?: number | null
  created_at: string
  acteurs: ActeurMini[]
  avancement_pct: number
  nb_taches: number
  nb_taches_terminees: number
  nb_blocages_ouverts: number
}

export interface Tache {
  id: number
  titre: string
  description?: string | null
  projet_id: number
  responsable_id?: number | null
  valideur_id?: number | null
  date_creation: string
  echeance: string
  statut: TaskStatus
  est_jalon: boolean
  date_completion?: string | null
  est_ambigue: boolean
  acteurs_en_conflit?: string | null
  note_ambiguite?: string | null
  projet_nom?: string | null
  responsable_nom?: string | null
  responsable_type?: string | null
  valideur_nom?: string | null
  est_en_retard: boolean
  sans_responsable: boolean
  nb_blocages_ouverts: number
}

export interface Blocage {
  id: number
  description: string
  tache_id: number
  signale_par_id?: number | null
  acteur_attendu_id: number
  action_attendue: string
  priorite: BlockagePriority
  date_ouverture: string
  date_resolution?: string | null
  statut: BlockageStatus
  commentaire_resolution?: string | null
  tache_titre?: string | null
  projet_id?: number | null
  projet_nom?: string | null
  signale_par_nom?: string | null
  acteur_attendu_nom?: string | null
  acteur_attendu_type?: string | null
  delai_jours: number
  est_ancien: boolean
  est_urgent: boolean
}

export interface Decision {
  id: number
  objet: string
  contenu?: string | null
  projet_id: number
  tache_id?: number | null
  emetteur_id: number
  destinataire_id: number
  date_emission: string
  date_reception?: string | null
  statut_reception: DecisionStatus
  projet_nom?: string | null
  tache_titre?: string | null
  emetteur_nom?: string | null
  destinataire_nom?: string | null
  delai_attente_jours: number
}

export interface AuditLog {
  id: number
  user_id?: number | null
  user_name: string
  user_role: string
  action: string
  entity_type: string
  entity_id?: number | null
  entity_label?: string | null
  details?: string | null
  created_at: string
}

export interface AlertItem {
  id: string
  category:
    | 'tache_en_retard'
    | 'tache_sans_responsable'
    | 'tache_ambigue'
    | 'blocage_ouvert'
    | 'blocage_ancien'
    | 'decision_non_recue'
    | 'echeance_proche'
  severity: 'critical' | 'high' | 'medium' | 'info'
  titre: string
  message: string
  entity_type: string
  entity_id: number
  projet_nom?: string | null
  acteur_concerne?: string | null
  date_reference?: string | null
  route: string
}

export interface DashboardData {
  kpis: {
    total_projets: number
    total_taches: number
    taches_terminees: number
    taches_en_cours: number
    taches_en_retard: number
    taches_sans_responsable: number
    taches_ambigues: number
    blocages_ouverts: number
    decisions_en_attente: number
  }
  indicateurs: AnalyticsData['indicateurs']
  charts: AnalyticsData['charts']
  taches_urgentes: Tache[]
  derniers_blocages: Blocage[]
  dernieres_decisions: Decision[]
  echeances_calendrier: Array<{
    id: number
    titre: string
    projet_id: number
    projet_nom?: string | null
    echeance: string
    statut: TaskStatus
    est_jalon: boolean
    est_en_retard: boolean
    sans_responsable: boolean
    responsable_nom?: string | null
  }>
  alertes: AlertItem[]
  total_alertes: number
}

export interface AnalyticsData {
  indicateurs: {
    proportion_taches_attribuees: {
      valeur: number | null
      cible: number
      unite: string
      num: number
      den: number
      atteint: boolean
    }
    delai_moyen_blocages: {
      valeur: number | null
      cible: number
      unite: string
      nb_resolus: number
      nb_ouverts: number
      atteint: boolean
    }
    respect_jalons: {
      valeur: number | null
      cible: number
      unite: string
      num: number
      den: number
      total_jalons: number
      atteint: boolean
    }
  }
  charts: {
    taches_par_statut: Array<{ name: string; value: number }>
    projets_par_statut: Array<{ name: string; value: number }>
    evolution_blocages: Array<{ periode: string; ouverts: number; resolus: number }>
    evolution_taches: Array<{
      periode: string
      planifiees: number
      terminees: number
      en_retard: number
    }>
    progression_projets: Array<{
      id: number
      nom: string
      ecole: string
      statut: string
      avancement: number
      taches_terminees: number
      total_taches: number
    }>
    delais_par_blocage: Array<{
      id: number
      label: string
      delai_jours: number
      cible: number
    }>
  }
  decisions_summary: {
    total: number
    recues: number
    en_attente: number
  }
}

export interface ScenarioItem {
  numero: number
  titre: string
  source_entretien: string
  description: string
  comportement_attendu: string
  etat: 'conflit_actif' | 'resolu'
  nb_cas_actifs: number
  elements: Array<Record<string, any>>
}
