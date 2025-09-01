import { useDateTimePicker } from "@web/core/datetime/datetime_picker_hook";
import { Component } from "@odoo/owl";
import { registry } from "@web/core/registry";
import { standardWidgetProps } from "@web/views/widgets/standard_widget_props";
import { useService } from "@web/core/utils/hooks";
// import { ConfirmationDialog } from "@web/core/confirmation_dialog/confirmation_dialog";
// import { _t } from "@web/core/l10n/translation";
import { serializeDate } from "@web/core/l10n/dates";

export class ButtonNewContractWidget extends Component {
    static template = "hr.ButtonNewContract";
    static props = {
        ...standardWidgetProps,
    };

    /** @override **/
    setup() {
        super.setup();
        this.orm = useService("orm");
        this.dialog = useService("dialog");

        this.dateTimePicker = useDateTimePicker({
            target: `datetime-picker-target-new-contract`,
            onApply: (date) => {
                if (date) {
                    this.tryCreateContract(serializeDate(date));
                }
            },
            get pickerProps() {
                return { type: "date" };
            },
        });
    }

    onClickNewContractBtn() {
        this.dateTimePicker.open();
    }

    async tryCreateContract(date) {
        await this.createContract(date);
        return;
        // const confirmation_dialog_message = await this.orm.call("hr.employee", "get_new_contract_confirmation_message", [
        //     [this.props.record.evalContext.id],
        //     date,
        // ]);
        // const contracts = (await this.orm.call("hr.employee", "get_formatted_contracts", [
        //     [this.props.record.evalContext.id],
        //     ['contract_date_start', 'contract_date_end'],
        //     date,
        // ]))[this.props.record.evalContext.id];
        //
        // const same_date_start = contracts.find(contract => contract.contract_date_start === date);
        // if (same_date_start) {
        //     await this.loadVersion(same_date_start.id);
        //     return;
        // }
        //
        // const same_date_version = contracts.find(contract => contract.date_version === date);
        // if (same_date_version) {
        //     // TODO: set end date to date - 1 for all versions before sharing the same contract_date_start
        //     //       and set the contract_date_start to date for this version and all future ones sharing the
        //     //       same contract_date_start. Keep the same contract_end_date ?
        //     await this.loadVersion(same_date_version.id);
        //     return;
        // }
        //
        // debugger
        // contracts.forEach(contract => {
        //     if (contract_date_start === date) {
        //
        //     }
        //     if (contract_date_start <= date && contract.contract_date_end === false) {
        //         this.dialog.add(ConfirmationDialog, {
        //             body: _t("This will end the current contract at [chosen date - 1 day] and create a new one. Are you sure you want to continue? %s", date),
        //             confirmLabel: "Create",
        //             cancelLabel: "Discard",
        //             confirm: () => { this.createContract(date); },
        //             cancel: () => {},
        //         });
        //     }
        //     else {
        //         if (contract_date_start <= date <= contract_date_end) {
        //             this.dialog.add(ConfirmationDialog, {
        //                 body: _t("This will end the current contract at [chosen date - 1 day] and create a new one. Are you sure you want to continue? %s", date),
        //                 confirmLabel: "Create",
        //                 cancelLabel: "Discard",
        //                 confirm: () => { this.createContract(date); },
        //                 cancel: () => {},
        //             });
        //         }
        //     }
        // })
    }

    async createContract(date) {
        const new_contract = await this.orm.call("hr.employee", "create_contract", [
            [this.props.record.evalContext.id],
            date,
        ]);
        await this.loadVersion(new_contract);
    }

    async loadVersion(version_id) {
        const { record } = this.props;
        await record.save();
        await this.props.record.model.load({
            context: {
                ...this.props.record.model.env.searchModel.context,
                version_id: version_id,
            },
        });
    }
}

export const buttonNewContractWidget = {
    component: ButtonNewContractWidget,
};

registry.category("view_widgets").add("button_new_contract", buttonNewContractWidget);
