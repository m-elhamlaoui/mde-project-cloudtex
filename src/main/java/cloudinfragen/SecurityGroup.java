/**
 */
package cloudinfragen;

import org.eclipse.emf.common.util.EList;

/**
 * <!-- begin-user-doc -->
 * A representation of the model object '<em><b>Security Group</b></em>'.
 * <!-- end-user-doc -->
 *
 * <p>
 * The following features are supported:
 * </p>
 * <ul>
 *   <li>{@link cloudinfragen.SecurityGroup#getInboundRules <em>Inbound Rules</em>}</li>
 *   <li>{@link cloudinfragen.SecurityGroup#getOutboundRules <em>Outbound Rules</em>}</li>
 *   <li>{@link cloudinfragen.SecurityGroup#getVpc <em>Vpc</em>}</li>
 * </ul>
 *
 * @see cloudinfragen.CloudinfragenPackage#getSecurityGroup()
 * @model
 * @generated
 */
public interface SecurityGroup extends CloudResource {
	/**
	 * Returns the value of the '<em><b>Inbound Rules</b></em>' attribute list.
	 * The list contents are of type {@link java.lang.String}.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Inbound Rules</em>' attribute list.
	 * @see cloudinfragen.CloudinfragenPackage#getSecurityGroup_InboundRules()
	 * @model
	 * @generated
	 */
	EList<String> getInboundRules();

	/**
	 * Returns the value of the '<em><b>Outbound Rules</b></em>' attribute list.
	 * The list contents are of type {@link java.lang.String}.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Outbound Rules</em>' attribute list.
	 * @see cloudinfragen.CloudinfragenPackage#getSecurityGroup_OutboundRules()
	 * @model
	 * @generated
	 */
	EList<String> getOutboundRules();

	/**
	 * Returns the value of the '<em><b>Vpc</b></em>' reference.
	 * It is bidirectional and its opposite is '{@link cloudinfragen.VPC#getSecurityGroups <em>Security Groups</em>}'.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Vpc</em>' reference.
	 * @see #setVpc(VPC)
	 * @see cloudinfragen.CloudinfragenPackage#getSecurityGroup_Vpc()
	 * @see cloudinfragen.VPC#getSecurityGroups
	 * @model opposite="securityGroups" required="true"
	 * @generated
	 */
	VPC getVpc();

	/**
	 * Sets the value of the '{@link cloudinfragen.SecurityGroup#getVpc <em>Vpc</em>}' reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Vpc</em>' reference.
	 * @see #getVpc()
	 * @generated
	 */
	void setVpc(VPC value);

} // SecurityGroup
