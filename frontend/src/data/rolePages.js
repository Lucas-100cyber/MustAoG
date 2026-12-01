export const rolePageContent = {
  member: {
    label: "Member",
    pages: {
      home: {
        heading: "Welcome to your community",
        description: "Find your next step and stay connected with MUST AoG.",
        cards: [
          { title: "Services", description: "See what's coming up.", page: "services" },
          { title: "My cell", description: "Connect with your cell group.", page: "cell" },
          { title: "My profile", description: "Keep your details up to date.", page: "profile" },
        ],
      },
      services: {
        heading: "Services and events",
        description: "Browse church gatherings and let the team know you're attending.",
        action: {
          title: "Register interest",
          fields: [
            { name: "service", label: "Service or event", type: "text" },
            { name: "note", label: "Note (optional)", type: "text", required: false },
          ],
        },
      },
      cell: {
        heading: "My cell",
        description: "Connect with your cell group and share a prayer request.",
        action: {
          title: "Share a prayer request",
          fields: [{ name: "message", label: "Prayer request", type: "textarea" }],
        },
      },
      profile: {
        heading: "My profile",
        description: "Update your own contact details.",
        action: {
          title: "Update my details",
          fields: [
            { name: "name", label: "Full name", type: "text" },
            { name: "phone", label: "Phone number", type: "tel" },
          ],
        },
      },
      dashboard: {
        heading: "Member dashboard",
        description: "Your church life at a glance.",
        cards: [
          { title: "Upcoming services", description: "Plan your next gathering.", page: "services" },
          { title: "Cell community", description: "Check in with your cell.", page: "cell" },
          { title: "Personal details", description: "Manage your contact information.", page: "profile" },
        ],
      },
    },
  },
  "cell-admin": {
    label: "Cell Admin",
    pages: {
      home: {
        heading: "Cell leader home",
        description: "Coordinate your cell and support its members.",
        cards: [
          { title: "Cell administration", description: "Manage membership and attendance.", page: "cell" },
          { title: "Cell gatherings", description: "Plan a cell gathering.", page: "services" },
          { title: "Member contacts", description: "Review cell contact records.", page: "profile" },
        ],
      },
      services: {
        heading: "Cell gatherings",
        description: "Plan and publish gatherings for your cell.",
        action: {
          title: "Schedule a cell gathering",
          fields: [
            { name: "title", label: "Gathering name", type: "text" },
            { name: "date", label: "Date", type: "date" },
            { name: "location", label: "Location", type: "text" },
          ],
        },
      },
      cell: {
        heading: "Cell administration",
        description: "Maintain your cell member list and attendance notes.",
        action: {
          title: "Add a cell member",
          fields: [
            { name: "name", label: "Member name", type: "text" },
            { name: "contact", label: "Contact details", type: "text" },
          ],
        },
      },
      profile: {
        heading: "Cell member records",
        description: "Add a note to support member follow-up in your cell.",
        action: {
          title: "Record member follow-up",
          fields: [
            { name: "member", label: "Member name", type: "text" },
            { name: "note", label: "Follow-up note", type: "textarea" },
          ],
        },
      },
      dashboard: {
        heading: "Cell admin dashboard",
        description: "Your cell's people, gatherings, and follow-ups.",
        cards: [
          { title: "Cell members", description: "Add and review cell members.", page: "cell" },
          { title: "Gatherings", description: "Schedule your next cell gathering.", page: "services" },
          { title: "Follow-ups", description: "Keep track of member care.", page: "profile" },
        ],
      },
    },
  },
  "church-admin": {
    label: "Church Admin",
    pages: {
      home: {
        heading: "Church administration",
        description: "Coordinate church-wide operations and member services.",
        cards: [
          { title: "Church services", description: "Publish church-wide events.", page: "services" },
          { title: "Cell groups", description: "Maintain cell group records.", page: "cell" },
          { title: "Member accounts", description: "Manage member records.", page: "profile" },
        ],
      },
      services: {
        heading: "Church services",
        description: "Create and publish church-wide services and events.",
        action: {
          title: "Publish a church service",
          fields: [
            { name: "title", label: "Service or event", type: "text" },
            { name: "date", label: "Date", type: "date" },
            { name: "time", label: "Time", type: "time" },
            { name: "location", label: "Location", type: "text" },
          ],
        },
      },
      cell: {
        heading: "Cell group administration",
        description: "Create and maintain church cell group records.",
        action: {
          title: "Add a cell group",
          fields: [
            { name: "name", label: "Cell group name", type: "text" },
            { name: "leader", label: "Cell leader", type: "text" },
            { name: "location", label: "Meeting location", type: "text" },
          ],
        },
      },
      profile: {
        heading: "Member administration",
        description: "Maintain member records and assigned roles.",
        action: {
          title: "Update a member record",
          fields: [
            { name: "member", label: "Member name", type: "text" },
            { name: "role", label: "Assigned role", type: "text" },
            { name: "status", label: "Membership status", type: "text" },
          ],
        },
      },
      dashboard: {
        heading: "Church admin dashboard",
        description: "Church-wide services, cell groups, and member administration.",
        cards: [
          { title: "Services", description: "Publish church-wide activities.", page: "services" },
          { title: "Cells", description: "Maintain cell group records.", page: "cell" },
          { title: "Members", description: "Update member and role records.", page: "profile" },
        ],
      },
    },
  },
  "department-director": {
    label: "Department Director",
    pages: {
      home: {
        heading: "Department home",
        description: "Coordinate your ministry department and its teams.",
        cards: [
          { title: "Department activities", description: "Schedule department events.", page: "services" },
          { title: "Department teams", description: "Coordinate volunteers.", page: "cell" },
          { title: "Team directory", description: "Maintain department contacts.", page: "profile" },
        ],
      },
      services: {
        heading: "Department activities",
        description: "Schedule events and activities for your department.",
        action: {
          title: "Add a department activity",
          fields: [
            { name: "title", label: "Activity", type: "text" },
            { name: "date", label: "Date", type: "date" },
            { name: "location", label: "Location", type: "text" },
          ],
        },
      },
      cell: {
        heading: "Department teams",
        description: "Organize teams and assign volunteers to department work.",
        action: {
          title: "Add a team assignment",
          fields: [
            { name: "team", label: "Team", type: "text" },
            { name: "volunteer", label: "Volunteer", type: "text" },
            { name: "responsibility", label: "Responsibility", type: "text" },
          ],
        },
      },
      profile: {
        heading: "Department directory",
        description: "Maintain contact and service details for your team.",
        action: {
          title: "Add a team contact",
          fields: [
            { name: "name", label: "Name", type: "text" },
            { name: "ministryRole", label: "Ministry role", type: "text" },
            { name: "contact", label: "Contact details", type: "text" },
          ],
        },
      },
      dashboard: {
        heading: "Department director dashboard",
        description: "A focused view of your activities, volunteers, and team.",
        cards: [
          { title: "Activities", description: "Plan department events.", page: "services" },
          { title: "Teams", description: "Assign and coordinate volunteers.", page: "cell" },
          { title: "Directory", description: "Update team contact information.", page: "profile" },
        ],
      },
    },
  },
  superadmin: {
    label: "Superadmin",
    pages: {
      home: {
        heading: "Platform home",
        description: "Oversee platform operations and administrative workspaces.",
        cards: [
          { title: "Platform services", description: "Manage global service records.", page: "services" },
          { title: "Cell administration", description: "Manage all cell groups.", page: "cell" },
          { title: "User and role management", description: "Manage accounts and permissions.", page: "profile" },
        ],
      },
      services: {
        heading: "Platform services",
        description: "Manage global services and events.",
        action: {
          title: "Create a platform event",
          fields: [
            { name: "title", label: "Event", type: "text" },
            { name: "date", label: "Date", type: "date" },
            { name: "scope", label: "Audience or scope", type: "text" },
          ],
        },
      },
      cell: {
        heading: "Global cell administration",
        description: "Create cell groups and assign their administrators.",
        action: {
          title: "Create a cell group",
          fields: [
            { name: "name", label: "Cell group", type: "text" },
            { name: "administrator", label: "Cell administrator", type: "text" },
            { name: "status", label: "Status", type: "text" },
          ],
        },
      },
      profile: {
        heading: "Users and permissions",
        description: "Manage accounts, role assignments, and account status.",
        action: {
          title: "Assign an account role",
          fields: [
            { name: "user", label: "User email or ID", type: "text" },
            { name: "role", label: "Role", type: "text" },
            { name: "status", label: "Account status", type: "text" },
          ],
        },
      },
      dashboard: {
        heading: "Superadmin dashboard",
        description: "Global administrative tools for the platform.",
        cards: [
          { title: "Global events", description: "Manage platform-wide events.", page: "services" },
          { title: "Cell groups", description: "Manage all church cell groups.", page: "cell" },
          { title: "Users and roles", description: "Assign roles and manage accounts.", page: "profile" },
        ],
      },
    },
  },
  "program-coordinator": {
    label: "Program Coordinator",
    pages: {
      home: {
        heading: "Program coordination",
        description: "Plan church programs and coordinate teams and schedules.",
        cards: [
          { title: "Program schedule", description: "Schedule upcoming programs.", page: "services" },
          { title: "Program teams", description: "Coordinate volunteers.", page: "cell" },
          { title: "Participant contacts", description: "Maintain program contact lists.", page: "profile" },
        ],
      },
      services: {
        heading: "Program schedule",
        description: "Build and maintain the schedule for upcoming programs.",
        action: {
          title: "Schedule a program",
          fields: [
            { name: "title", label: "Program", type: "text" },
            { name: "date", label: "Date", type: "date" },
            { name: "time", label: "Time", type: "time" },
            { name: "location", label: "Location", type: "text" },
          ],
        },
      },
      cell: {
        heading: "Program teams",
        description: "Assign volunteers to upcoming program responsibilities.",
        action: {
          title: "Assign a program volunteer",
          fields: [
            { name: "program", label: "Program", type: "text" },
            { name: "volunteer", label: "Volunteer", type: "text" },
            { name: "responsibility", label: "Responsibility", type: "text" },
          ],
        },
      },
      profile: {
        heading: "Program contacts",
        description: "Maintain contact details for program participants and teams.",
        action: {
          title: "Add a program contact",
          fields: [
            { name: "name", label: "Name", type: "text" },
            { name: "program", label: "Program", type: "text" },
            { name: "contact", label: "Contact details", type: "text" },
          ],
        },
      },
      dashboard: {
        heading: "Program coordinator dashboard",
        description: "Schedules, volunteer assignments, and program contacts.",
        cards: [
          { title: "Schedule", description: "Create and update programs.", page: "services" },
          { title: "Volunteers", description: "Assign program responsibilities.", page: "cell" },
          { title: "Contacts", description: "Maintain program contact details.", page: "profile" },
        ],
      },
    },
  },
  secretary: {
    label: "Secretary",
    pages: {
      home: {
        heading: "Secretary home",
        description: "Publish church communications and keep key records current.",
        cards: [
          { title: "Announcements", description: "Post updates for the church.", href: "/secretary/announcements" },
          { title: "Birthdays", description: "Add birthdays to the church calendar.", href: "/secretary/birthdays" },
          { title: "Upcoming services", description: "Schedule church services.", href: "/secretary/upcoming-services" },
          { title: "Church directory", description: "Update church directory details.", page: "profile" },
        ],
      },
      services: {
        heading: "Announcements and services",
        description: "Publish announcements, birthdays, and upcoming services.",
        action: {
          title: "Publish an announcement or service",
          fields: [
            { name: "title", label: "Title", type: "text" },
            { name: "date", label: "Date (optional)", type: "date", required: false },
            { name: "details", label: "Announcement or service details", type: "textarea" },
          ],
        },
      },
      cell: {
        heading: "Church community records",
        description: "Maintain cell group records and community birthday listings.",
        action: {
          title: "Add a birthday or cell record",
          fields: [
            { name: "name", label: "Name or cell group", type: "text" },
            { name: "date", label: "Birthday or record date", type: "date", required: false },
            { name: "details", label: "Details", type: "text", required: false },
          ],
        },
      },
      profile: {
        heading: "Church directory",
        description: "Maintain contact details and directory information.",
        action: {
          title: "Update a directory entry",
          fields: [
            { name: "name", label: "Full name", type: "text" },
            { name: "contact", label: "Contact details", type: "text" },
            { name: "department", label: "Department or ministry", type: "text" },
          ],
        },
      },
      dashboard: {
        heading: "Secretary dashboard",
        description: "Quick access to church communications and records.",
        cards: [
          { title: "Announcements", description: "Publish church updates.", href: "/secretary/announcements" },
          { title: "Birthdays", description: "Maintain birthday records.", href: "/secretary/birthdays" },
          { title: "Upcoming services", description: "Schedule church services.", href: "/secretary/upcoming-services" },
          { title: "Church directory", description: "Update directory information.", page: "profile" },
        ],
      },
    },
  },
};

export const rolePageLabels = [
  { key: "home", label: "Home" },
  { key: "services", label: "Services" },
  { key: "cell", label: "Cell" },
  { key: "profile", label: "Profile" },
  { key: "dashboard", label: "Dashboard" },
];
