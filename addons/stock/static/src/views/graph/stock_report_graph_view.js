import { registry } from "@web/core/registry";
import { StockForecastedGraphView } from "../../stock_forecasted/forecasted_graph";
// import { StockForecastedGraphRenderer } from "../../stock_forecasted/forecasted_graph";
// import { graphView } from "@web/views/graph/graph_view";
// import { StockReportSearchModel } from "../search/stock_report_search_model";
// import { StockReportSearchPanel } from '../search/stock_report_search_panel';


export const StockReportGraphView = {
    ...StockForecastedGraphView,
    // SearchModel: StockReportSearchModel,
    // SearchPanel: StockReportSearchPanel,
};

registry.category("views").add("stock_report_graph_view", StockReportGraphView);
