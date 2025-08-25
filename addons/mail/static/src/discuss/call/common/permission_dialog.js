import { Component } from "@odoo/owl";

import { _t } from "@web/core/l10n/translation";

export class PermissionDialog extends Component {
    static props = {
        close: Function,
        primaryActionText: String,
        secondaryActionText: String,
        onPrimaryAction: Function,
        onSecondaryAction: Function,
        permissionType: {
            type: String,
            validate: (value) => ["camera", "microphone"].includes(value),
        },
    };
    static template = "discuss.PermissionDialog";

    async onClickPrimary() {
        await this.props.onPrimaryAction();
        this.props.close();
    }

    async onClickSecondary() {
        await this.props.onSecondaryAction();
        this.props.close();
    }

    get permissionPrompt() {
        return _t(
            "Do you want people to %s you in the meeting?",
            this.props.permissionType === "microphone" ? _t("hear") : _t("see")
        );
    }

    get permissionNote() {
        return _t(
            "You can still turn off your %s anytime in the meeting.",
            this.props.permissionType
        );
    }
}
