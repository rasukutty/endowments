frappe.ui.form.on('Email Fetch Settings', {
	refresh(frm) {
		frm.add_custom_button('Fetch Emails Now', () => {
			frappe.confirm(
				'This will connect to your IMAP server and pull unseen emails now. Continue?',
				() => {
					frappe.show_progress('Fetching emails...', 0, 100, 'Please wait');
					frappe.call({
						method: 'endowments.utils.email_fetcher.fetch_emails_now',
						freeze: true,
						freeze_message: 'Connecting to email server...',
						callback(r) {
							frappe.hide_progress();
							if (r.exc) {
								frappe.msgprint({
									title: 'Fetch Failed',
									message: r.exc,
									indicator: 'red'
								});
							} else {
								frappe.show_alert({
									message: 'Email fetch completed successfully',
									indicator: 'green'
								}, 4);
								frm.reload_doc();
							}
						},
						error() {
							frappe.hide_progress();
							frappe.msgprint({
								title: 'Connection Error',
								message: 'Could not connect to the email server. Check your IMAP settings and credentials.',
								indicator: 'red'
							});
						}
					});
				}
			);
		}, 'Actions');

		if (frm.doc.auth_method === 'OAuth2 - Microsoft 365') {
			frm.add_custom_button('How to get OAuth2 credentials', () => {
				frappe.msgprint({
					title: 'Microsoft 365 OAuth2 Setup',
					message: `<ol>
						<li>Go to <b>portal.azure.com</b> → Azure Active Directory → App registrations → New registration.</li>
						<li>Set redirect URI to <code>https://login.microsoftonline.com/common/oauth2/nativeClient</code>.</li>
						<li>Under <b>API permissions</b>, add <code>Office 365 Exchange Online → IMAP.AccessAsUser.All</code> (delegated) and grant admin consent.</li>
						<li>Under <b>Certificates &amp; secrets</b>, create a new client secret and copy it.</li>
						<li>Copy the <b>Application (client) ID</b> and <b>Directory (tenant) ID</b> from the Overview page.</li>
						<li>Run the following command to get the initial refresh token:<br>
						<code>python3 -c "import msal, json; app=msal.PublicClientApplication('&lt;CLIENT_ID&gt;', authority='https://login.microsoftonline.com/&lt;TENANT_ID&gt;'); flow=app.initiate_device_flow(scopes=['https://outlook.office365.com/IMAP.AccessAsUser.All','offline_access']); print(flow['message']); result=app.acquire_token_by_device_flow(flow); print(json.dumps(result))"</code></li>
						<li>Paste the <code>refresh_token</code> value from the output into the <b>Refresh Token</b> field.</li>
					</ol>`,
					indicator: 'blue'
				});
			}, 'Actions');
		}
	}
});
