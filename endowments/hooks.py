app_name = "endowments"
app_title = "endowments"
app_publisher = "apf"
app_description = "endowments"
app_email = "raju.srinivsan@azimpremjifoundation.org"
app_license = "mit"

# Apps
# ------------------

# required_apps = []

# Each item in the list will be shown as an app in the apps page.
# This is the tile on the Desk home (Desktop Settings > Desktop Page = "Apps").
add_to_apps_screen = [
	{
		"name": "endowments",
		"logo": "/assets/endowments/images/endowment-logo.svg",
		"title": "Endowment",
		"route": "/desk/endowment-home",
		"has_permission": "endowments.utils.apps_screen.has_app_permission",
		# Lower shows first; Framework is pinned last (1000).
		"sequence_id": 1,
	}
]

# Includes in <head>
# ------------------

# include js, css files in header of desk.html
# app_include_css = "/assets/endowments/css/endowments.css"
def _versioned(path):
	# Frappe adds no cache-busting version to non-bundled app scripts, and
	# /assets is served with a 12-hour browser cache - so without this,
	# edits to these files don't reach users until their cache expires.
	# The file's mtime changes the URL whenever the file changes (picked up
	# after `bench clear-cache` / a deploy).
	import os
	try:
		mtime = int(os.path.getmtime(os.path.join(os.path.dirname(__file__), "public", path)))
	except OSError:
		return f"/assets/endowments/{path}"
	return f"/assets/endowments/{path}?v={mtime}"


app_include_js = [
	_versioned("js/cashflow_field_suggestions.js"),
	_versioned("js/cashflow_portal.js"),
	_versioned("js/cashflow_legs.js"),
]

# include js, css files in header of web template
# web_include_css = "/assets/endowments/css/endowments.css"
# web_include_js = "/assets/endowments/js/endowments.js"

# include custom scss in every website theme (without file extension ".scss")
# website_theme_scss = "endowments/public/scss/website"

# include js, css files in header of web form
# webform_include_js = {"doctype": "public/js/doctype.js"}
# webform_include_css = {"doctype": "public/css/doctype.css"}

# include js in page
# page_js = {"page" : "public/js/file.js"}

# include js in doctype views
# doctype_js = {"doctype" : "public/js/doctype.js"}
# doctype_list_js = {"doctype" : "public/js/doctype_list.js"}
# doctype_tree_js = {"doctype" : "public/js/doctype_tree.js"}
# doctype_calendar_js = {"doctype" : "public/js/doctype_calendar.js"}

# Svg Icons
# ------------------
# include app icons in desk
# app_include_icons = "endowments/public/icons.svg"

# Home Pages
# ----------

# application home page (will override Website Settings)
# home_page = "login"

# website user home page (by Role)
# role_home_page = {
# 	"Role": "home_page"
# }

# Generators
# ----------

# automatically create page for each record of this doctype
# website_generators = ["Web Page"]

# Jinja
# ----------

# add methods and filters to jinja environment
# jinja = {
# 	"methods": "endowments.utils.jinja_methods",
# 	"filters": "endowments.utils.jinja_filters"
# }

# Installation
# ------------

# before_install = "endowments.install.before_install"
# after_install = "endowments.install.after_install"

# Uninstallation
# ------------

# before_uninstall = "endowments.uninstall.before_uninstall"
# after_uninstall = "endowments.uninstall.after_uninstall"

# Integration Setup
# ------------------
# To set up dependencies/integrations with other apps
# Name of the app being installed is passed as an argument

# before_app_install = "endowments.utils.before_app_install"
# after_app_install = "endowments.utils.after_app_install"

# Integration Cleanup
# -------------------
# To clean up dependencies/integrations with other apps
# Name of the app being uninstalled is passed as an argument

# before_app_uninstall = "endowments.utils.before_app_uninstall"
# after_app_uninstall = "endowments.utils.after_app_uninstall"

# Desk Notifications
# ------------------
# See frappe.core.notifications.get_notification_config

# notification_config = "endowments.notifications.get_notification_config"

# Permissions
# -----------
# Permissions evaluated in scripted ways

# permission_query_conditions = {
# 	"Event": "frappe.desk.doctype.event.event.get_permission_query_conditions",
# }

has_permission = {
    "File": "endowments.endowments.doctype.fund_document.fund_document.has_file_permission",
}

# DocType Class
# ---------------
# Override standard doctype classes

# override_doctype_class = {
# 	"ToDo": "custom_app.overrides.CustomToDo"
# }

# Document Events
# ---------------
# Hook on document methods and events

# doc_events = {
# 	"*": {
# 		"on_update": "method",
# 		"on_cancel": "method",
# 		"on_trash": "method"
# 	}
# }

# Scheduled Tasks
# ---------------

scheduler_events = {
	"all": [
		"endowments.utils.email_fetcher.fetch_emails_scheduled"
	],
}

# Testing
# -------

# before_tests = "endowments.install.before_tests"

# Overriding Methods
# ------------------------------
#
# override_whitelisted_methods = {
# 	"frappe.desk.doctype.event.event.get_events": "endowments.event.get_events"
# }
#
# each overriding function accepts a `data` argument;
# generated from the base implementation of the doctype dashboard,
# along with any modifications made in other Frappe apps
# override_doctype_dashboards = {
# 	"Task": "endowments.task.get_dashboard_data"
# }

# exempt linked doctypes from being automatically cancelled
#
# auto_cancel_exempted_doctypes = ["Auto Repeat"]

# Ignore links to specified DocTypes when deleting documents
# -----------------------------------------------------------

# ignore_links_on_delete = ["Communication", "ToDo"]

# Request Events
# ----------------
# before_request = ["endowments.utils.before_request"]
# after_request = ["endowments.utils.after_request"]

# Job Events
# ----------
# before_job = ["endowments.utils.before_job"]
# after_job = ["endowments.utils.after_job"]

# User Data Protection
# --------------------

# user_data_fields = [
# 	{
# 		"doctype": "{doctype_1}",
# 		"filter_by": "{filter_by}",
# 		"redact_fields": ["{field_1}", "{field_2}"],
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_2}",
# 		"filter_by": "{filter_by}",
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_3}",
# 		"strict": False,
# 	},
# 	{
# 		"doctype": "{doctype_4}"
# 	}
# ]

# Authentication and authorization
# --------------------------------

# auth_hooks = [
# 	"endowments.auth.validate"
# ]

# Automatically update python controller files with type annotations for this app.
# export_python_type_annotations = True

# default_log_clearing_doctypes = {
# 	"Logging DocType Name": 30  # days to retain logs
# }


# The "Endowments" Workspace Sidebar fixture below was exported before the
# Cashflow shortcuts were merged into it (see
# patches/v1_0/fix_orphan_cashflow_sidebar.py), so its JSON still has 0
# items. Fixture sync runs after patches on every `bench migrate` and
# reimports that stale JSON, wiping the merge straight back out - so the
# merge has to be re-applied here, after fixture sync, not just as a patch.
after_migrate = [
	"endowments.endowments.cashflow_utils.setup.merge_cashflow_shortcuts_into_sidebar",
]

# "Workspace Sidebar" only exists on newer Frappe versions - importing it
# crashes fixture sync entirely (ModuleNotFoundError) on a site that can't
# actually use that doctype, taking down `bench migrate` for every fixture
# in this list, not just that one. Production hits this with a stale
# DocType.module pointer ("Core" there, "Desk" in every Frappe source this
# app has shipped against) - find_spec() on either path can itself raise
# ModuleNotFoundError instead of returning None (seen locally too, when an
# intermediate package segment doesn't exist), so this is wrapped in
# try/except rather than trusted to fail quietly.
def _workspace_sidebar_importable():
    import importlib.util

    for candidate in ("frappe.core.doctype.workspace_sidebar.workspace_sidebar",
                       "frappe.desk.doctype.workspace_sidebar.workspace_sidebar"):
        try:
            if importlib.util.find_spec(candidate):
                return True
        except (ImportError, ModuleNotFoundError, ValueError):
            continue
    return False


_fixtures = [
    "Workspace",
    "Asset Head Sub Head",
    "Current Fund Status",
    "Fund Document Category",
    {"doctype": "Role", "filters": [["name", "in", ["Cashflow Manager", "Cashflow Reviewer", "Cashflow Viewer"]]]},
    {"doctype": "Number Card", "filters": [["module", "=", "endowments"], ["document_type", "=", "Cashflow"]]},
]
if _workspace_sidebar_importable():
    _fixtures.insert(0, "Workspace Sidebar")
fixtures = _fixtures
