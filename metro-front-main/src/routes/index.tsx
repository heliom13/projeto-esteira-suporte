import React from "react";
import {BrowserRouter, Route, Routes} from "react-router-dom";
import MainLayout from "../layouts/main";
import Clients from "../pages/client";
import ClientForm from "../pages/client/form";
import Flows from "../pages/flow";
import FlowForm from "../pages/flow/form";
import Properties from "../pages/property";
import PropertyForm from "../pages/property/form";
import Processes from "../pages/process";
import PropertySellForm from "../pages/process/form";
import StepForm from "../pages/steps/form";
import Steps from "../pages/steps";
import Flow from "../pages/flow/view";
import ChangeStep from "../pages/process/changeStep";
import ProcessDossier from "../pages/process/dossier";
import Documents from "../pages/documents";
import DocumentsForm from "../pages/documents/form";
import Seller from "../pages/seller";
import SellerForm from "../pages/seller/form";
import MobileLayout from "../layouts/main/mobile";
import ExternalSale from "../pages/externalProcess";
import ExternalProcessProperty from "../pages/externalProperty";
import ExternalSaleSeller from "../pages/externalSeller";
import Login from "../pages/login";
import EntrarEcometro from "../pages/login/entrarEcometro";
import PrivateRoute from "./privateRoute";
import Home from "../pages/home";
import ForgotOrResetPassword from "../pages/login/forgotOrReset";
import EndProcess from "../pages/process/endProcess";
import ProcessInvoice from "../pages/process/invoice";
import Board from "../pages/process/board";
import Proposal from "../pages/proposal/ProposalList"
import CreateProposal from "../pages/proposal/create"
import RoleBasedRoute from "./RoleBasedRoute";
import Error403 from "../pages/403/Error403";
import Users from "../pages/users";
import UsersCreate from "../pages/users/create";
import UsersEdit from "../pages/users/edit";
import LoginLogs from "../pages/users/loginLogs";
import CriarFluxo from "../pages/criar-fluxo";
import RequireWorkspace from "./RequireWorkspace";
import WorkspaceSelect from "../pages/workspace-select";
import RegularizacaoLayout from "../layouts/regularizacao";
import RegularizacaoHome from "../pages/regularizacao";
import GlobalHistory from "../pages/history";
import Tasks from "../pages/tasks";

export default function AppRoutes() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="login" element={<Login/>}/>
                <Route path="entrar-ecometro" element={<EntrarEcometro/>}/>
                <Route path="redefinir-senha" element={<ForgotOrResetPassword/>}/>

                <Route path="external" element={<MobileLayout/>}>
                    <Route
                        path="cliente-comprador/:externalId"
                        element={<ExternalSale/>}
                    />
                    <Route path="imovel/:externalId" element={<ExternalProcessProperty/>}/>
                    <Route
                        path="vendedor/:externalId"
                        element={<ExternalSaleSeller/>}
                    />
                </Route>
                <Route element={<PrivateRoute/>}>
                    <Route path="escolha" element={<WorkspaceSelect/>}/>
                    <Route element={<RequireWorkspace workspace="regularizacao"/>}>
                        <Route element={<RegularizacaoLayout/>}>
                            <Route path="regularizacao">
                                <Route path="" element={<RegularizacaoHome/>}/>
                                <Route path="cadastrar" element={<CreateProposal/>}/>
                                <Route path="clientes">
                                    <Route path="" element={<Clients/>}/>
                                    <Route path="cadastrar" element={<ClientForm/>}/>
                                    <Route path="atualizar/:id" element={<ClientForm/>}/>
                                </Route>
                                <Route path="fluxos">
                                    <Route path="" element={<Flows/>}/>
                                    <Route path="cadastrar" element={<FlowForm/>}/>
                                    <Route path="visualizar/:id" element={<Flow/>}/>
                                    <Route path="atualizar/:id" element={<FlowForm/>}/>
                                </Route>
                                <Route path="processos">
                                    <Route path="" element={<Processes/>}/>
                                    <Route path="cadastrar" element={<PropertySellForm/>}/>
                                    <Route path="mudar-etapa/:id" element={<ChangeStep/>}/>
                            <Route path="dossie/:id" element={<ProcessDossier/>}/>
                                    <Route path="finalizar-processo/:id" element={<EndProcess/>}/>
                                    <Route path="nota/:id" element={<ProcessInvoice/>}/>
                                </Route>
                                <Route path="historico" element={<GlobalHistory/>}/>
                                <Route path="tarefas" element={<Tasks/>}/>
                            </Route>
                        </Route>
                    </Route>
                    <Route element={<RequireWorkspace workspace="financiamento"/>}>
                    <Route element={<MainLayout/>}>
                        <Route path="/" element={<Home/>}/>
                        <Route path="esteira" element={<Board/>}/>
                        <Route path="bancos" element={<RoleBasedRoute requiredRoles={["ADMIN", "ANALYST"]}/>}>
                            <Route path="" element={<Flows/>}/>
                            <Route path="cadastrar" element={<FlowForm/>}/>
                            <Route path="visualizar/:id" element={<Flow/>}/>
                            <Route path="atualizar/:id" element={<FlowForm/>}/>
                        </Route>
                        <Route path="passos" element={<RoleBasedRoute requiredRoles={["ADMIN", "ANALYST"]}/>}>
                            <Route path="" element={<Steps/>}/>
                            <Route path="cadastrar" element={<StepForm/>}/>
                            <Route path="atualizar/:id" element={<StepForm/>}/>
                        </Route>
                        <Route path="cliente-comprador"
                               element={<RoleBasedRoute requiredRoles={["ADMIN", "ANALYST", "SECRETARY"]}/>}>
                            <Route path="" element={<Clients/>}/>
                            <Route path="cadastrar" element={<ClientForm/>}/>
                            <Route path="atualizar/:id" element={<ClientForm/>}/>
                        </Route>
                        <Route path="cliente-vendedor"
                               element={<RoleBasedRoute requiredRoles={["ADMIN", "ANALYST", "SECRETARY"]}/>}>
                            <Route path="" element={<Properties/>}/>
                            <Route path="cadastrar" element={<PropertyForm/>}/>
                            <Route path="atualizar/:id" element={<PropertyForm/>}/>
                        </Route>
                        <Route path="propostas" element={<RoleBasedRoute requiredRoles={["ADMIN", "ANALYST"]}/>}>
                            <Route path="" element={<Proposal/>}/>
                            <Route path="cadastrar" element={<CreateProposal/>}/>
                            <Route path="cadastrar/:id" element={<CreateProposal/>}/>
                        </Route>
                        <Route path="processos"
                               element={<RoleBasedRoute requiredRoles={["ADMIN", "ANALYST", "PROCESSOR"]}/>}>
                            <Route path="" element={<Processes/>}/>
                            <Route path="cadastrar" element={<PropertySellForm/>}/>
                            <Route path="mudar-etapa/:id" element={<ChangeStep/>}/>
                            <Route path="dossie/:id" element={<ProcessDossier/>}/>
                            <Route path="finalizar-processo/:id" element={<EndProcess/>}/>
                            <Route path="nota/:id" element={<ProcessInvoice/>}/>
                        </Route>
                        <Route path="documentos" element={<RoleBasedRoute requiredRoles={["ADMIN"]}/>}>
                            <Route path="" element={<Documents/>}/>
                            <Route path="cadastrar" element={<DocumentsForm/>}/>
                            <Route path="atualizar/:id" element={<DocumentsForm/>}/>
                        </Route>
                        <Route path="imobiliaria"
                               element={<RoleBasedRoute requiredRoles={["ADMIN", "ANALYST", "SECRETARY"]}/>}>
                            <Route path="" element={<Seller/>}/>
                            <Route path="cadastrar" element={<SellerForm/>}/>
                            <Route path="atualizar/:id" element={<SellerForm/>}/>
                        </Route>
                        <Route path="usuarios" element={<RoleBasedRoute requiredRoles={["ADMIN"]}/>}>
                            <Route path="" element={<Users/>}/>
                            <Route path="cadastrar" element={<UsersCreate/>}/>
                            <Route path="atualizar" element={<UsersEdit/>}/>
                            <Route path="logs" element={<LoginLogs/>}/>
                        </Route>
                        <Route path="historico" element={<GlobalHistory/>}/>
                        <Route path="tarefas" element={<Tasks/>}/>
                        <Route path="criar-fluxo" element={<RoleBasedRoute requiredRoles={["ADMIN", "ANALYST"]}/>}>
                            <Route path=":tipo" element={<CriarFluxo/>}/>
                        </Route>
                    </Route>
                    </Route>
                </Route>
                <Route path="403" element={<Error403/>}/>
            </Routes>
        </BrowserRouter>
    );
}
