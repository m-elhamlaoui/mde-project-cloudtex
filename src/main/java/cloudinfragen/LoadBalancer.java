/**
 */
package cloudinfragen;

import org.eclipse.emf.common.util.EList;

/**
 * <!-- begin-user-doc -->
 * A representation of the model object '<em><b>Load Balancer</b></em>'.
 * <!-- end-user-doc -->
 *
 * <p>
 * The following features are supported:
 * </p>
 * <ul>
 *   <li>{@link cloudinfragen.LoadBalancer#getType <em>Type</em>}</li>
 *   <li>{@link cloudinfragen.LoadBalancer#getVpc <em>Vpc</em>}</li>
 *   <li>{@link cloudinfragen.LoadBalancer#getSubnets <em>Subnets</em>}</li>
 *   <li>{@link cloudinfragen.LoadBalancer#getSecurityGroups <em>Security Groups</em>}</li>
 *   <li>{@link cloudinfragen.LoadBalancer#getInstances <em>Instances</em>}</li>
 *   <li>{@link cloudinfragen.LoadBalancer#getAutoScalingGroups <em>Auto Scaling Groups</em>}</li>
 * </ul>
 *
 * @see cloudinfragen.CloudinfragenPackage#getLoadBalancer()
 * @model
 * @generated
 */
public interface LoadBalancer extends CloudResource {
	/**
	 * Returns the value of the '<em><b>Type</b></em>' attribute.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Type</em>' attribute.
	 * @see #setType(String)
	 * @see cloudinfragen.CloudinfragenPackage#getLoadBalancer_Type()
	 * @model required="true"
	 * @generated
	 */
	String getType();

	/**
	 * Sets the value of the '{@link cloudinfragen.LoadBalancer#getType <em>Type</em>}' attribute.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Type</em>' attribute.
	 * @see #getType()
	 * @generated
	 */
	void setType(String value);

	/**
	 * Returns the value of the '<em><b>Vpc</b></em>' reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Vpc</em>' reference.
	 * @see #setVpc(VPC)
	 * @see cloudinfragen.CloudinfragenPackage#getLoadBalancer_Vpc()
	 * @model required="true"
	 * @generated
	 */
	VPC getVpc();

	/**
	 * Sets the value of the '{@link cloudinfragen.LoadBalancer#getVpc <em>Vpc</em>}' reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Vpc</em>' reference.
	 * @see #getVpc()
	 * @generated
	 */
	void setVpc(VPC value);

	/**
	 * Returns the value of the '<em><b>Subnets</b></em>' reference list.
	 * The list contents are of type {@link cloudinfragen.Subnet}.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Subnets</em>' reference list.
	 * @see cloudinfragen.CloudinfragenPackage#getLoadBalancer_Subnets()
	 * @model required="true"
	 * @generated
	 */
	EList<Subnet> getSubnets();

	/**
	 * Returns the value of the '<em><b>Security Groups</b></em>' reference list.
	 * The list contents are of type {@link cloudinfragen.SecurityGroup}.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Security Groups</em>' reference list.
	 * @see cloudinfragen.CloudinfragenPackage#getLoadBalancer_SecurityGroups()
	 * @model
	 * @generated
	 */
	EList<SecurityGroup> getSecurityGroups();

	/**
	 * Returns the value of the '<em><b>Instances</b></em>' reference list.
	 * The list contents are of type {@link cloudinfragen.ComputeInstance}.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Instances</em>' reference list.
	 * @see cloudinfragen.CloudinfragenPackage#getLoadBalancer_Instances()
	 * @model
	 * @generated
	 */
	EList<ComputeInstance> getInstances();

	/**
	 * Returns the value of the '<em><b>Auto Scaling Groups</b></em>' reference list.
	 * The list contents are of type {@link cloudinfragen.AutoScalingGroup}.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Auto Scaling Groups</em>' reference list.
	 * @see cloudinfragen.CloudinfragenPackage#getLoadBalancer_AutoScalingGroups()
	 * @model
	 * @generated
	 */
	EList<AutoScalingGroup> getAutoScalingGroups();

} // LoadBalancer
