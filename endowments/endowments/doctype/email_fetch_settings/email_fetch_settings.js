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
								message: 'Could not connect to the email server. Check your IMAP settings and password.',
								indicator: 'red'
							});
						}
					});
				}
			);
		}, 'Actions');
	}
});
