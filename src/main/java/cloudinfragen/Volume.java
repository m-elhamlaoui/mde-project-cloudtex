/**
 */
package cloudinfragen;


/**
 * <!-- begin-user-doc -->
 * A representation of the model object '<em><b>Volume</b></em>'.
 * <!-- end-user-doc -->
 *
 * <p>
 * The following features are supported:
 * </p>
 * <ul>
 *   <li>{@link cloudinfragen.Volume#getSize <em>Size</em>}</li>
 *   <li>{@link cloudinfragen.Volume#isEncrypted <em>Encrypted</em>}</li>
 *   <li>{@link cloudinfragen.Volume#getVolumeType <em>Volume Type</em>}</li>
 *   <li>{@link cloudinfragen.Volume#getAttachedTo <em>Attached To</em>}</li>
 * </ul>
 *
 * @see cloudinfragen.CloudinfragenPackage#getVolume()
 * @model
 * @generated
 */
public interface Volume extends CloudResource {
	/**
	 * Returns the value of the '<em><b>Size</b></em>' attribute.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Size</em>' attribute.
	 * @see #setSize(int)
	 * @see cloudinfragen.CloudinfragenPackage#getVolume_Size()
	 * @model required="true"
	 * @generated
	 */
	int getSize();

	/**
	 * Sets the value of the '{@link cloudinfragen.Volume#getSize <em>Size</em>}' attribute.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Size</em>' attribute.
	 * @see #getSize()
	 * @generated
	 */
	void setSize(int value);

	/**
	 * Returns the value of the '<em><b>Encrypted</b></em>' attribute.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Encrypted</em>' attribute.
	 * @see #setEncrypted(boolean)
	 * @see cloudinfragen.CloudinfragenPackage#getVolume_Encrypted()
	 * @model
	 * @generated
	 */
	boolean isEncrypted();

	/**
	 * Sets the value of the '{@link cloudinfragen.Volume#isEncrypted <em>Encrypted</em>}' attribute.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Encrypted</em>' attribute.
	 * @see #isEncrypted()
	 * @generated
	 */
	void setEncrypted(boolean value);

	/**
	 * Returns the value of the '<em><b>Volume Type</b></em>' attribute.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Volume Type</em>' attribute.
	 * @see #setVolumeType(String)
	 * @see cloudinfragen.CloudinfragenPackage#getVolume_VolumeType()
	 * @model
	 * @generated
	 */
	String getVolumeType();

	/**
	 * Sets the value of the '{@link cloudinfragen.Volume#getVolumeType <em>Volume Type</em>}' attribute.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Volume Type</em>' attribute.
	 * @see #getVolumeType()
	 * @generated
	 */
	void setVolumeType(String value);

	/**
	 * Returns the value of the '<em><b>Attached To</b></em>' reference.
	 * It is bidirectional and its opposite is '{@link cloudinfragen.ComputeInstance#getVolumes <em>Volumes</em>}'.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Attached To</em>' reference.
	 * @see #setAttachedTo(ComputeInstance)
	 * @see cloudinfragen.CloudinfragenPackage#getVolume_AttachedTo()
	 * @see cloudinfragen.ComputeInstance#getVolumes
	 * @model opposite="volumes"
	 * @generated
	 */
	ComputeInstance getAttachedTo();

	/**
	 * Sets the value of the '{@link cloudinfragen.Volume#getAttachedTo <em>Attached To</em>}' reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Attached To</em>' reference.
	 * @see #getAttachedTo()
	 * @generated
	 */
	void setAttachedTo(ComputeInstance value);

} // Volume
