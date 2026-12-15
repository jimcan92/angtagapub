import {
	mysqlTable,
	int,
	varchar,
	text,
	boolean,
	date,
	json,
	timestamp,
	mysqlEnum,
	unique,
	index,
	primaryKey
} from 'drizzle-orm/mysql-core';

export const department = mysqlTable('department', {
	id: int('id').autoincrement().primaryKey(),
	name: varchar('name', { length: 100 }).notNull(),
	code: varchar('code', { length: 20 }),
	description: varchar('description', { length: 255 }),
	headId: varchar('head_id', { length: 36 }),
	website: varchar('website', { length: 255 }),
	email: varchar('email', { length: 255 }),
	logo: varchar('logo', { length: 255 }),
	isActive: boolean('is_active').notNull().default(true),
	createdAt: timestamp('created_at').notNull().defaultNow(),
	updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
});

export const student = mysqlTable(
	'student',
	{
		id: int('id').autoincrement().primaryKey(),
		studentNumber: varchar('student_number', { length: 32 }).notNull(),
		lastName: varchar('last_name', { length: 100 }).notNull(),
		firstName: varchar('first_name', { length: 100 }).notNull(),
		middleName: varchar('middle_name', { length: 100 }),
		birthdate: date('birthdate'),
		sexAtBirth: mysqlEnum('sex_at_birth', ['male', 'female', 'intersex']),
		gender: varchar('gender', { length: 32 }),
		religion: varchar('religion', { length: 100 }),
		citizenship: varchar('citizenship', { length: 100 }),
		civilStatus: mysqlEnum('civil_status', ['single', 'married', 'widowed', 'separated', 'divorced']),
		email: varchar('email', { length: 191 }),
		cellphone: varchar('cellphone', { length: 32 }),
		messengerName: varchar('messenger_name', { length: 100 }),
		college: varchar('college', { length: 100 }),
		program: varchar('program', { length: 100 }),
		major: varchar('major', { length: 100 }),
		section: varchar('section', { length: 50 }),
		yearLevel: varchar('year_level', { length: 20 }),
		currentAddress: text('current_address'),
		permanentAddress: text('permanent_address'),
		isSoloParent: boolean('is_solo_parent').notNull().default(false),
		isChildOfSoloParent: boolean('is_child_of_solo_parent').notNull().default(false),
		isPwd: boolean('is_pwd').notNull().default(false),
		pwdCategories: json('pwd_categories').$type<string[]>(),
		isStudentAthlete: boolean('is_student_athlete').notNull().default(false),
		fatherName: varchar('father_name', { length: 191 }),
		fatherContact: varchar('father_contact', { length: 32 }),
		motherName: varchar('mother_name', { length: 191 }),
		motherContact: varchar('mother_contact', { length: 32 }),
		householdIncomeBracket: varchar('household_income_bracket', { length: 64 }),
		householdSize: int('household_size'),
		emergencyContactName: varchar('emergency_contact_name', { length: 191 }),
		emergencyContactRelationship: varchar('emergency_contact_relationship', { length: 100 }),
		emergencyContactNumber: varchar('emergency_contact_number', { length: 32 }),
		emergencyContactFacebook: varchar('emergency_contact_facebook', { length: 191 }),
		emergencyContactAddress: text('emergency_contact_address'),
		enrolledStatus: mysqlEnum('enrolled_status', ['active', 'inactive', 'graduated', 'dropped'])
			.notNull()
			.default('active'),
		createdAt: timestamp('created_at').notNull().defaultNow(),
		updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
	},
	(t) => [
		unique('student_number_unique').on(t.studentNumber),
		index('idx_last_first').on(t.lastName, t.firstName),
		index('idx_program_year').on(t.program, t.yearLevel)
	]
);

export const employee = mysqlTable('employee', {
	id: varchar('id', { length: 50 }).primaryKey(),
	firstName: varchar('first_name', { length: 100 }).notNull(),
	lastName: varchar('last_name', { length: 100 }).notNull(),
	middleName: varchar('middle_name', { length: 100 }),
	suffix: varchar('suffix', { length: 20 }),
	email: varchar('email', { length: 255 }),
	position: varchar('position', { length: 100 }),
	departmentId: int('department_id'),
	category: varchar('category', { length: 100 }),
	employmentStatus: varchar('employment_status', { length: 100 }),
	status: varchar('status', { length: 20 }).notNull().default('Active'),
	gender: varchar('gender', { length: 20 }),
	createdAt: timestamp('created_at').notNull().defaultNow(),
	updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
}, (t) => [
	index('idx_employee_email').on(t.email),
	index('idx_employee_dept').on(t.departmentId)
]);

export const building = mysqlTable('building', {
	id: int('id').autoincrement().primaryKey(),
	name: varchar('name', { length: 100 }).notNull(),
	code: varchar('code', { length: 20 }),
	isActive: boolean('is_active').notNull().default(true),
	createdAt: timestamp('created_at').notNull().defaultNow(),
	updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
});

export const room = mysqlTable('room', {
	id: int('id').autoincrement().primaryKey(),
	name: varchar('name', { length: 100 }).notNull(),
	code: varchar('code', { length: 20 }),
	buildingId: int('building_id'),
	floor: varchar('floor', { length: 20 }),
	capacity: int('capacity'),
	type: mysqlEnum('type', ['lab', 'lecture', 'office']).notNull().default('lecture'),
	departmentId: int('department_id'),
	isActive: boolean('is_active').notNull().default(true),
	createdAt: timestamp('created_at').notNull().defaultNow(),
	updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
});

// ── Academic reference tables ─────────────────────────────────────────────────

export const academicCollege = mysqlTable('academic_college', {
	id: int('id').autoincrement().primaryKey(),
	name: varchar('name', { length: 100 }).notNull(),
	code: varchar('code', { length: 20 }).notNull(),
	isActive: boolean('is_active').notNull().default(true),
	sortOrder: int('sort_order').notNull().default(0),
	createdAt: timestamp('created_at').notNull().defaultNow(),
	updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
}, (t) => [
	unique('academic_college_code_unique').on(t.code),
	index('academic_college_active_sort_idx').on(t.isActive, t.sortOrder)
]);

export const academicProgram = mysqlTable('academic_program', {
	id: int('id').autoincrement().primaryKey(),
	collegeId: int('college_id').notNull(),
	name: varchar('name', { length: 100 }).notNull(),
	code: varchar('code', { length: 30 }).notNull(),
	isActive: boolean('is_active').notNull().default(true),
	sortOrder: int('sort_order').notNull().default(0),
	createdAt: timestamp('created_at').notNull().defaultNow(),
	updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
}, (t) => [
	unique('academic_program_code_unique').on(t.code),
	index('academic_program_college_idx').on(t.collegeId),
	index('academic_program_active_sort_idx').on(t.isActive, t.sortOrder)
]);

export const academicSection = mysqlTable('academic_section', {
	id: int('id').autoincrement().primaryKey(),
	programId: int('program_id').notNull(),
	yearLevel: varchar('year_level', { length: 10 }).notNull(),
	schoolYearId: int('school_year_id').notNull(),
	name: varchar('name', { length: 10 }).notNull(),
	isActive: boolean('is_active').notNull().default(true),
	createdAt: timestamp('created_at').notNull().defaultNow(),
	updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
}, (t) => [
	unique('academic_section_unique').on(t.programId, t.yearLevel, t.schoolYearId, t.name),
	index('academic_section_program_idx').on(t.programId),
	index('academic_section_sy_idx').on(t.schoolYearId)
]);

// ── School year & system settings ─────────────────────────────────────────────

export const schoolYear = mysqlTable('school_year', {
	id: int('id').autoincrement().primaryKey(),
	label: varchar('label', { length: 32 }).notNull(),
	startYear: int('start_year').notNull(),
	endYear: int('end_year').notNull(),
	isActive: boolean('is_active').notNull().default(false),
	createdAt: timestamp('created_at').notNull().defaultNow()
}, (t) => [
	unique('school_year_label_unique').on(t.label),
	index('school_year_active_idx').on(t.isActive)
]);

export const sysSettings = mysqlTable('sys_settings', {
	key: varchar('key', { length: 64 }).notNull(),
	value: text('value').notNull(),
	updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
}, (t) => [primaryKey({ columns: [t.key] })]);
