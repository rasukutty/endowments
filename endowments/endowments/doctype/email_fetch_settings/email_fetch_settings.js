frappe.ui.form.on("Email Fetch Settings", {
	refresh(frm) {
		frm.add_custom_button(
			"Fetch Emails Now",
			() => {
				frappe.confirm(
					"This will connect to your email account and pull unseen emails now. Continue?",
					() => {
						frappe.show_progress("Fetching emails...", 0, 100, "Please wait");
						frappe.call({
							method: "endowments.utils.email_fetcher.fetch_emails_now",
							freeze: true,
							freeze_message: "Connecting to email server...",
							callback(r) {
								frappe.hide_progress();
								if (r.exc) {
									frappe.msgprint({
										title: "Fetch Failed",
										message: r.exc,
										indicator: "red",
									});
								} else {
									frappe.show_alert(
										{
											message: "Email fetch completed successfully",
											indicator: "green",
										},
										4
									);
									frm.reload_doc();
								}
							},
							error() {
								frappe.hide_progress();
								frappe.msgprint({
									title: "Connection Error",
									message:
										"Could not connect to the email server. Check your settings and credentials.",
									indicator: "red",
								});
							},
						});
					}
				);
			},
			"Actions"
		);

		if (frm.doc.auth_method === "Microsoft Graph") {
			if (frm.doc.ms_graph_connected) {
				// Show connected status
				frm.dashboard.set_headline_alert(
					'<span style="color:green;font-weight:bold;">✓ Connected to Microsoft 365</span> — emails will be fetched via Microsoft Graph API'
				);

				frm.add_custom_button(
					"Re-authenticate Microsoft",
					() => {
						_openMicrosoftSignIn(frm);
					},
					"Actions"
				);
			} else {
				// Not connected yet — show sign-in button prominently
				frm.dashboard.set_headline_alert(
					'<span style="color:orange;font-weight:bold;">⚠ Not signed in</span> — click "Sign in with Microsoft" to authorize email access'
				);

				frm.add_custom_button(
					"Sign in with Microsoft",
					() => {
						_openMicrosoftSignIn(frm);
					},
					"Actions"
				);
			}
		}
	},
});

function _openMicrosoftSignIn(frm) {
	if (!frm.doc.oauth_client_id || !frm.doc.oauth_tenant_id) {
		frappe.msgprint({
			title: "Missing Credentials",
			message:
				"Please enter and save the <b>Client ID</b> and <b>Tenant ID</b> first before signing in.",
			indicator: "orange",
		});
		return;
	}

	frappe.call({
		method: "endowments.utils.email_fetcher.get_microsoft_graph_auth_url",
		callback(r) {
			if (!r.message) return;

			const { auth_url, redirect_uri } = r.message;

			frappe.msgprint({
				title: "Step 1 — Register Redirect URI in Azure",
				message: `Before signing in, make sure this URL is added as a <b>Redirect URI</b> in your Azure App Registration:<br><br>
					<code style="background:#f5f5f5;padding:6px 10px;border-radius:4px;display:block;word-break:break-all;">${redirect_uri}</code><br>
					<i>Azure Portal → App registrations → your app → Authentication → Add a platform → Web → paste the URL above</i><br><br>
					Once added, click <b>Open Sign-in Window</b> below.`,
				primary_action: {
					label: "Open Sign-in Window",
					action() {
						const popup = window.open(
							auth_url,
							"ms_signin",
							"width=520,height=640,left=400,top=100"
						);

						// Listen for the tab/popup to close after successful auth
						const timer = setInterval(() => {
							if (popup && popup.closed) {
								clearInterval(timer);
								frappe.show_alert(
									{
										message: "Checking Microsoft sign-in status...",
										indicator: "blue",
									},
									3
								);
								setTimeout(() => frm.reload_doc(), 2000);
							}
						}, 1000);
					},
				},
			});
		},
	});
}
